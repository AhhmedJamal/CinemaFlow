<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\TransactionType;
use App\Models\Booking;
use App\Models\CreditTransaction;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class WalletLedgerService
{
    public function deposit(
        User $user,
        string $amount,
        string $idempotencyKey,
        ?string $description = 'شحن رصيد المحفظة',
        ?Booking $booking = null,
    ): CreditTransaction {
        return $this->recordMovement(
            user: $user,
            type: TransactionType::Deposit,
            signedAmount: $this->normalizePositiveAmount($amount),
            idempotencyKey: $idempotencyKey,
            description: $description,
            booking: $booking,
        );
    }

    public function debitForBooking(
        User $user,
        Booking $booking,
        string $amount,
        string $idempotencyKey,
        ?string $description = null,
    ): CreditTransaction {
        $positiveAmount = $this->normalizePositiveAmount($amount);

        return $this->recordMovement(
            user: $user,
            type: TransactionType::BookingDebit,
            signedAmount: '-' . $positiveAmount,
            idempotencyKey: $idempotencyKey,
            description: $description ?? "خصم مقابل حجز رقم {$booking->uuid}",
            booking: $booking,
        );
    }

    public function refundForCancellation(
        User $user,
        Booking $booking,
        string $refundAmount,
        string $idempotencyKey,
        ?string $description = null,
    ): CreditTransaction {
        $positiveAmount = $this->normalizePositiveAmount($refundAmount);

        return $this->recordMovement(
            user: $user,
            type: TransactionType::CancellationRefund,
            signedAmount: $positiveAmount,
            idempotencyKey: $idempotencyKey,
            description: $description ?? "استرداد رصيد إلغاء حجز رقم {$booking->uuid}",
            booking: $booking,
        );
    }

    protected function normalizePositiveAmount(string $amount): string
    {
        if (! is_numeric($amount) || (float) $amount <= 0) {
            throw new RuntimeException('قيمة المبلغ يجب أن تكون رقمًا أكبر من الصفر.');
        }

        return number_format((float) $amount, 2, '.', '');
    }

    protected function recordMovement(
        User $user,
        TransactionType $type,
        string $signedAmount,
        string $idempotencyKey,
        ?string $description,
        ?Booking $booking,
    ): CreditTransaction {
        return DB::transaction(function () use (
            $user,
            $type,
            $signedAmount,
            $idempotencyKey,
            $description,
            $booking,
        ): CreditTransaction {
            $existing = CreditTransaction::query()
                ->where('idempotency_key', $idempotencyKey)
                ->first();

            if ($existing !== null) {
                return $existing;
            }

            /** @var User $lockedUser */
            $lockedUser = User::query()
                ->whereKey($user->id)
                ->lockForUpdate()
                ->firstOrFail();

            $currentBalance = (float) $lockedUser->credit_balance;
            $delta = (float) $signedAmount;
            $newBalance = round($currentBalance + $delta, 2);

            if ($newBalance < 0) {
                throw new RuntimeException('رصيد المحفظة غير كافٍ لإتمام العملية.');
            }

            $lockedUser->update([
                'credit_balance' => number_format($newBalance, 2, '.', ''),
            ]);

            $user->credit_balance = $lockedUser->credit_balance;

            return CreditTransaction::query()->create([
                'user_id' => $lockedUser->id,
                'booking_id' => $booking?->id,
                'type' => $type,
                'amount' => number_format(abs($delta), 2, '.', ''),
                'balance_after' => number_format($newBalance, 2, '.', ''),
                'idempotency_key' => $idempotencyKey,
                'description' => $description,
            ]);
        });
    }
}