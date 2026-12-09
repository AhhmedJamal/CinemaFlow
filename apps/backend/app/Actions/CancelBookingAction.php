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

class CancelBookingAction
{
    public function __construct(
        private readonly WalletLedgerService $walletLedgerService,
    ) {
    }

    public function calculateRefundPercentage(Booking $booking): float
    {
        $booking->loadMissing('showtime');

        if ($booking->showtime === null) {
            return 0.0;
        }

        $hoursUntilShowtime = now()->diffInMinutes($booking->showtime->starts_at, false) / 60;

        if ($hoursUntilShowtime > 3.0) {
            return 100.0;
        }

        if ($hoursUntilShowtime >= 1.0) {
            return 50.0;
        }

        return 0.0;
    }

    public function execute(User $user, Booking $booking, string $idempotencyKey): Booking
    {
        return DB::transaction(function () use ($user, $booking, $idempotencyKey): Booking {
            /** @var Booking $lockedBooking */
            $lockedBooking = Booking::query()
                ->with('showtime')
                ->whereKey($booking->id)
                ->lockForUpdate()
                ->firstOrFail();

            $isOwner = (int) $lockedBooking->user_id === (int) $user->id;
            $isPrivileged = $user->role?->canCheckInTickets() ?? false;
            
            if (!$isOwner && !$isPrivileged) {
                throw new RuntimeException('لا يحق لك إلغاء هذا الحجز.');
            }

            if ($lockedBooking->status === BookingStatus::Cancelled) {
                return $lockedBooking->load(['seats.seat', 'showtime.movie', 'showtime.hall']);
            }

            if (!$lockedBooking->status->canCancel()) {
                throw new RuntimeException('لا يمكن إلغاء هذا الحجز في حالته الحالية.');
            }

            $refundAmount = '0.00';

            if ($lockedBooking->status === BookingStatus::Confirmed) {
                $refundPercent = $this->calculateRefundPercentage($lockedBooking);
                $calculatedRefund = round(((float) $lockedBooking->total_amount * $refundPercent) / 100, 2);
                $refundAmount = number_format($calculatedRefund, 2, '.', '');

                if ($calculatedRefund > 0) {
                    $this->walletLedgerService->refundForCancellation(
                        user: $lockedBooking->user,
                        booking: $lockedBooking,
                        refundAmount: $refundAmount,
                        idempotencyKey: $idempotencyKey,
                    );
                }
            }

            ShowtimeSeat::query()
                ->where('booking_id', $lockedBooking->id)
                ->lockForUpdate()
                ->update([
                    'booking_id' => null,
                    'status' => ShowtimeSeatStatus::Available,
                    'held_until' => null,
                ]);

            $lockedBooking->update([
                'status' => BookingStatus::Cancelled,
                'refunded_amount' => $refundAmount,
                'cancelled_at' => now(),
                'held_until' => null,
            ]);

            return $lockedBooking->load(['seats.seat', 'showtime.movie', 'showtime.hall']);
        });
    }
}