<?php

declare(strict_types=1);

use App\Actions\CancelBookingAction;
use App\Enums\SeatType;
use App\Models\Booking;
use App\Models\Seat;
use App\Models\Showtime;
use App\Services\PricingService;
use App\Services\WalletLedgerService;
use Illuminate\Support\Carbon;

test('calculates seat price using showtime multipliers and sums selected seats', function () {
    $pricingService = new PricingService();

    $showtime = new Showtime([
        'base_price' => '100.00',
        'vip_multiplier' => '1.50',
        'couple_multiplier' => '2.00',
    ]);

    $standardSeat = new Seat(['seat_type' => SeatType::Standard]);
    $vipSeat = new Seat(['seat_type' => SeatType::Vip]);
    $coupleSeat = new Seat(['seat_type' => SeatType::Couple]);

    expect($pricingService->calculateSeatPrice($showtime, $standardSeat))->toBe('100.00')
        ->and($pricingService->calculateSeatPrice($showtime, $vipSeat))->toBe('150.00')
        ->and($pricingService->calculateSeatPrice($showtime, $coupleSeat))->toBe('200.00')
        ->and($pricingService->calculateSeatsTotal($showtime, collect([$standardSeat, $vipSeat, $coupleSeat])))->toBe('450.00');
});

test('calculates cancellation refund percentage based on time remaining before showtime', function () {
    Carbon::setTestNow(Carbon::parse('2026-12-10 18:00:00', 'UTC'));

    $action = new CancelBookingAction(new WalletLedgerService());

    $moreThanThreeHoursShowtime = new Showtime([
        'starts_at' => Carbon::parse('2026-12-10 21:30:00', 'UTC'),
    ]);
    $bookingFullRefund = new Booking(['showtime' => $moreThanThreeHoursShowtime]);
    $bookingFullRefund->setRelation('showtime', $moreThanThreeHoursShowtime);

    $twoHoursShowtime = new Showtime([
        'starts_at' => Carbon::parse('2026-12-10 20:00:00', 'UTC'),
    ]);
    $bookingHalfRefund = new Booking();
    $bookingHalfRefund->setRelation('showtime', $twoHoursShowtime);

    $thirtyMinutesShowtime = new Showtime([
        'starts_at' => Carbon::parse('2026-12-10 18:30:00', 'UTC'),
    ]);
    $bookingZeroRefund = new Booking();
    $bookingZeroRefund->setRelation('showtime', $thirtyMinutesShowtime);

    expect($action->calculateRefundPercentage($bookingFullRefund))->toBe(100.0)
        ->and($action->calculateRefundPercentage($bookingHalfRefund))->toBe(50.0)
        ->and($action->calculateRefundPercentage($bookingZeroRefund))->toBe(0.0);

    Carbon::setTestNow();
});