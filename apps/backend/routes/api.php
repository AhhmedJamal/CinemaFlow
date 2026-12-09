<?php

declare(strict_types=1);

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\BookingController;
use App\Http\Controllers\Api\V1\ShowtimeSeatController;
use App\Http\Controllers\Api\V1\WalletController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:10,1');

    Route::middleware('auth:sanctum')->group(function (): void {
        Route::post('/auth/logout', [AuthController::class, 'logout']);

        Route::get('/showtimes/{showtime}/seats', [ShowtimeSeatController::class, 'index']);

        Route::get('/bookings', [BookingController::class, 'index']);
        Route::post('/showtimes/{showtime}/hold', [BookingController::class, 'hold'])->middleware('throttle:30,1');
        Route::post('/bookings/{booking}/confirm', [BookingController::class, 'confirm']);
        Route::patch('/bookings/{booking}/cancel', [BookingController::class, 'cancel']);

        Route::get('/wallet', [WalletController::class, 'index']);
        Route::post('/wallet/top-up', [WalletController::class, 'topUp']);

        Route::get('/movies', [\App\Http\Controllers\Api\V1\MovieController::class, 'index']);
        Route::get('/movies/{movie}', [\App\Http\Controllers\Api\V1\MovieController::class, 'show']);
    });
});