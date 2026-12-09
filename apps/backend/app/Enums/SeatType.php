<?php

declare(strict_types=1);

namespace App\Enums;

enum SeatType: string
{
    case Standard = 'standard';
    case Vip = 'vip';
    case Couple = 'couple';

    public function label(): string
    {
        return match ($this) {
            self::Standard => 'عادي',
            self::Vip => 'VIP',
            self::Couple => 'مزدوج',
        };
    }

    public function defaultMultiplier(): float
    {
        return match ($this) {
            self::Standard => 1.0,
            self::Vip => 1.5,
            self::Couple => 1.8,
        };
    }
}