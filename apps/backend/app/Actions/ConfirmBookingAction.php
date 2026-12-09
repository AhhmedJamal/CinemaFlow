<?php

declare(strict_types=1);

namespace App\Actions;

use App\Enums\BookingStatus;
use App\Enums\ShowtimeSeatStatus;
use App\Models\Booking;
use App\Models\ShowtimeSeat;
use App\Models\User;
use App\Services\WalletLedgerService;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class ConfirmBookingAction
{
    public function __construct(
        private readonly WalletLedgerService $walletLedgerService,
    ) {}

    public function execute(User $user, Booking $booking, string $idempotencyKey): Booking
    {
        return DB::transaction(function () use ($user, $booking, $idempotencyKey): Booking {
            /** @var Booking $lockedBooking */
            $lockedBooking = Booking::query()
                ->whereKey($booking->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ((int) $lockedBooking->user_id !== (int) $user->id) {
                throw new RuntimeException('لا يحق لك تأكيد حجز يخص مستخدمًا آخر.');
            }

            if ($lockedBooking->status === BookingStatus::Confirmed) {
                return $lockedBooking->load(['seats.seat', 'showtime.movie', 'showtime.hall']);
            }

            if (! $lockedBooking->status->canConfirm()) {
                throw new RuntimeException('لا يمكن تأكيد هذا الحجز في حالته الحالية.');
            }

            if ($lockedBooking->held_until !== null && $lockedBooking->held_until->isPast()) {
                $lockedBooking->update([
                    'status' => BookingStatus::Expired,
                ]);

                ShowtimeSeat::query()
                    ->where('booking_id', $lockedBooking->id)
                    ->where('status', ShowtimeSeatStatus::Held)
                    ->update([
                        'booking_id' => null,
                        'status' => ShowtimeSeatStatus::Available,
                        'held_until' => null,
                    ]);

                throw new RuntimeException('انتهت مهلة الحجز المؤقت وتم تحرير المقاعد.');
            }

            $lockedSeats = ShowtimeSeat::query()
                ->where('booking_id', $lockedBooking->id)
                ->orderBy('id')
                ->lockForUpdate()
                ->get();

            if ($lockedSeats->isEmpty()) {
                throw new RuntimeException('لا توجد مقاعد مرتبطة بهذا الحجز.');
            }

            foreach ($lockedSeats as $seat) {
                if ($seat->status !== ShowtimeSeatStatus::Held) {
                    throw new RuntimeException('أحد مقاعد الحجز لم يعد في حالة حجز مؤقت.');
                }
            }

            $this->walletLedgerService->debitForBooking(
                user: $user,
                booking: $lockedBooking,
                amount: (string) $lockedBooking->total_amount,
                idempotencyKey: $idempotencyKey,
            );

            ShowtimeSeat::query()
                ->whereIn('id', $lockedSeats->pluck('id'))
                ->update([
                    'status' => ShowtimeSeatStatus::Booked,
                    'held_until' => null,
                ]);

            $lockedBooking->update([
                'status' => BookingStatus::Confirmed,
                'confirmed_at' => now(),
                'held_until' => null,
            ]);

            return $lockedBooking->load(['seats.seat', 'showtime.movie', 'showtime.hall']);
        });
    }
}