<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\WalletLedgerService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use RuntimeException;

class WalletController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $transactions = $user->creditTransactions()
            ->latest('created_at')
            ->paginate(20);

        return response()->json([
            'credit_balance' => (string) $user->credit_balance,
            'transactions' => $transactions,
        ]);
    }

    public function topUp(Request $request, WalletLedgerService $walletLedgerService): JsonResponse
    {
        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'min:1', 'max:100000'],
            'description' => ['nullable', 'string', 'max:255'],
        ]);

        $idempotencyKey = (string) ($request->header('Idempotency-Key') ?: Str::uuid());

        try {
            $transaction = $walletLedgerService->deposit(
                user: $request->user(),
                amount: (string) $validated['amount'],
                idempotencyKey: $idempotencyKey,
                description: $validated['description'] ?? 'شحن رصيد المحفظة',
            );
        } catch (RuntimeException $exception) {
            return response()->json([
                'message' => $exception->getMessage(),
            ], 422);
        }

        return response()->json([
            'credit_balance' => (string) $request->user()->fresh()->credit_balance,
            'transaction' => [
                'id' => $transaction->id,
                'type' => $transaction->type->value,
                'amount' => (string) $transaction->amount,
                'balance_after' => (string) $transaction->balance_after,
                'created_at' => $transaction->created_at?->toIso8601String(),
            ],
        ], 201);
    }
}