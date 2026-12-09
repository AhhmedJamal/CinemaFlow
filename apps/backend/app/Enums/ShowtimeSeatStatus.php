<?php

declare(strict_types=1);

namespace App\Enums;

enum ShowtimeSeatStatus: string
{
    case Available = 'available';
    case Held = 'held';
    case Booked = 'booked';

    public function isSelectable(): bool
    {
        return $this === self::Available;
    }
}