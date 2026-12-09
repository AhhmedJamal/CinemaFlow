<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\SeatType;
use App\Models\Seat;
use App\Models\Showtime;
use Illuminate\Support\Collection;

class PricingService
{
    public function resolveMultiplier(Showtime $showtime, SeatType $seatType): float
    {
        return match ($seatType) {
            SeatType::Standard => 1.0,
            SeatType::Vip => (float) ($showtime->vip_multiplier ?? $seatType->defaultMultiplier()),
            SeatType::Couple => (float) ($showtime->couple_multiplier ?? $seatType->defaultMultiplier()),
        };
    }

    public function calculateSeatPrice(Showtime $showtime, Seat $seat): string
    {
        $basePrice = (float) $showtime->base_price;
        $multiplier = $this->resolveMultiplier($showtime, $seat->seat_type);
        $finalPrice = $basePrice * $multiplier;

        return number_format($finalPrice, 2, '.', '');
    }

    /**
     * @param  Collection<int, Seat>  $seats
     */
    public function calculateSeatsTotal(Showtime $showtime, Collection $seats): string
    {
        $total = 0.0;

        foreach ($seats as $seat) {
            $total += (float) $this->calculateSeatPrice($showtime, $seat);
        }

        return number_format($total, 2, '.', '');
    }
}