<?php

declare(strict_types=1);

namespace App\Actions;

use App\Enums\BookingStatus;
use App\Enums\ShowtimeSeatStatus;
use App\Models\Booking;
use App\Models\Showtime;
use App\Models\ShowtimeSeat;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class HoldSeatsAction
{
    private const HOLD_MINUTES = 5;

    /**
     * @param  array<int, int>  $seatIds
     */
    public function execute(User $user, Showtime $showtime, array $seatIds): Booking
    {
        $uniqueSeatIds = array_values(array_unique(array_map('intval', $seatIds)));

        if ($uniqueSeatIds === []) {
            throw new RuntimeException('يجب اختيار مقعد واحد على الأقل للحجز.');
        }

        return DB::transaction(function () use ($user, $showtime, $uniqueSeatIds): Booking {
            $now = now();
            $heldUntil = $now->copy()->addMinutes(self::HOLD_MINUTES);

            // أولًا: نحرر أي كراسي في هذه الحفلة كانت Held وانتهت مدتها بالفعل
            ShowtimeSeat::query()
                ->where('showtime_id', $showtime->id)
                ->where('status', ShowtimeSeatStatus::Held)
                ->whereNotNull('held_until')
                ->where('held_until', '<=', $now)
                ->lockForUpdate()
                ->update([
                    'status' => ShowtimeSeatStatus::Available,
                    'booking_id' => null,
                    'held_until' => null,
                ]);

            // ثانيًا: نقفل الصفوف المطلوبة في showtime_seats لمنع التزامن
            $seats = ShowtimeSeat::query()
                ->where('showtime_id', $showtime->id)
                ->whereIn('seat_id', $uniqueSeatIds)
                ->orderBy('id')
                ->lockForUpdate()
                ->get();

            if ($seats->count() !== count($uniqueSeatIds)) {
                throw new RuntimeException('أحد المقاعد المختارة غير موجود في هذه الحفلة.');
            }

            foreach ($seats as $seat) {
                if ($seat->status !== ShowtimeSeatStatus::Available) {
                    throw new RuntimeException("المقعد رقم {$seat->seat_id} غير متاح حاليًا.");
                }
            }

            $totalAmount = 0.0;
            foreach ($seats as $seat) {
                $totalAmount += (float) $seat->price;
            }

            // ثالثًا: ننشئ الحجز المؤقت
            $booking = Booking::query()->create([
                'user_id' => $user->id,
                'showtime_id' => $showtime->id,
                'status' => BookingStatus::Held,
                'total_amount' => number_format($totalAmount, 2, '.', ''),
                'refunded_amount' => '0.00',
                'held_until' => $heldUntil,
            ]);

            // رابعًا: نربط الكراسي بالحجز ونحدّث حالتها إلى Held
            ShowtimeSeat::query()
                ->whereIn('id', $seats->pluck('id'))
                ->update([
                    'booking_id' => $booking->id,
                    'status' => ShowtimeSeatStatus::Held,
                    'held_until' => $heldUntil,
                ]);

            return $booking->load(['seats.seat', 'showtime.movie', 'showtime.hall']);
        });
    }
}