<?php

declare(strict_types=1);

namespace App\Enums;

enum TransactionType: string
{
    case Deposit = 'deposit';
    case BookingDebit = 'booking_debit';
    case CancellationRefund = 'cancellation_refund';
    case AdminAdjustment = 'admin_adjustment';

    public function isCredit(): bool
    {
        return in_array($this, [self::Deposit, self::CancellationRefund], true);
    }

    public function isDebit(): bool
    {
        return $this === self::BookingDebit;
    }
}