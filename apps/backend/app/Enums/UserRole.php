<?php

declare(strict_types=1);

namespace App\Enums;

enum UserRole: string
{
    case Customer = 'customer';
    case Staff = 'staff';
    case Admin = 'admin';

    public function canCheckInTickets(): bool
    {
        return in_array($this, [self::Staff, self::Admin], true);
    }
}