<?php

declare(strict_types=1);

namespace App\Enums;

enum BookingStatus: string
{
    case Held = 'held';
    case Confirmed = 'confirmed';
    case Cancelled = 'cancelled';
    case Expired = 'expired';

    public function canConfirm(): bool
    {
        return $this === self::Held;
    }

    public function canCancel(): bool
    {
        return in_array($this, [self::Held, self::Confirmed], true);
    }

    public function isFinal(): bool
    {
        return in_array($this, [self::Cancelled, self::Expired], true);
    }
}