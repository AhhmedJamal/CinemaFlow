<?php

declare(strict_types=1);

use App\Enums\BookingStatus;
use App\Enums\ShowtimeSeatStatus;
use App\Models\Booking;
use App\Models\Cinema;
use App\Models\Hall;
use App\Models\Movie;
use App\Models\Seat;
use App\Models\Showtime;
use App\Models\ShowtimeSeat;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

function createShowtimeWithSeats(Carbon $startsAt, string $price = '100.00'): array
{
    $cinema = Cinema::query()->create([
        'name' => 'سينما المنصورة',
        'city' => 'المنصورة',
        'address' => 'شارع المشاية',
        'is_active' => true,
    ]);

    $hall = Hall::query()->create([
        'cinema_id' => $cinema->id,
        'name' => 'قاعة 1',
        'rows_count' => 2,
        'cols_count' => 2,
    ]);

    $movie = Movie::query()->create([
        'title' => 'فيلم اختبار',
        'slug' => 'test-movie-' . uniqid(),
        'synopsis' => 'ملخص الفيلم',
        'duration_minutes' => 120,
        'rating' => 8.5,
        'is_now_showing' => true,
    ]);

    $showtime = Showtime::query()->create([
        'movie_id' => $movie->id,
        'hall_id' => $hall->id,
        'starts_at' => $startsAt,
        'base_price' => $price,
        'vip_multiplier' => '1.50',
        'couple_multiplier' => '1.80',
        'status' => 'scheduled',
    ]);

    $seat1 = Seat::query()->create([
        'hall_id' => $hall->id,
        'row_label' => 'A',
        'seat_number' => 1,
        'seat_type' => 'standard',
    ]);

    $seat2 = Seat::query()->create([
        'hall_id' => $hall->id,
        'row_label' => 'A',
        'seat_number' => 2,
        'seat_type' => 'standard',
    ]);

    $showtimeSeat1 = ShowtimeSeat::query()->create([
        'showtime_id' => $showtime->id,
        'seat_id' => $seat1->id,
        'price' => $price,
        'status' => ShowtimeSeatStatus::Available,
    ]);

    $showtimeSeat2 = ShowtimeSeat::query()->create([
        'showtime_id' => $showtime->id,
        'seat_id' => $seat2->id,
        'price' => $price,
        'status' => ShowtimeSeatStatus::Available,
    ]);

    return [$showtime, $seat1, $seat2, $showtimeSeat1, $showtimeSeat2];
}

test('wallet top-up is idempotent when retrying with the same key', function () {
    $user = User::factory()->create();
    Sanctum::actingAs($user);

    $headers = ['Idempotency-Key' => 'topup-key-001'];

    $this->withHeaders($headers)
        ->postJson('/api/v1/wallet/top-up', ['amount' => 100])
        ->assertCreated()
        ->assertJsonPath('credit_balance', '100.00');

    $this->withHeaders($headers)
        ->postJson('/api/v1/wallet/top-up', ['amount' => 100])
        ->assertCreated()
        ->assertJsonPath('credit_balance', '100.00');

    expect($user->fresh()->credit_balance)->toBe('100.00')
        ->and($user->creditTransactions()->count())->toBe(1);
});

test('prevents double-holding a seat and supports confirm then full refund on cancellation', function () {
    Carbon::setTestNow(Carbon::parse('2026-12-10 12:00:00', 'UTC'));

    [$showtime, $seat1] = createShowtimeWithSeats(
        Carbon::parse('2026-12-10 18:00:00', 'UTC'),
        '100.00'
    );

    $userA = User::factory()->create(['credit_balance' => '200.00']);
    $userB = User::factory()->create(['credit_balance' => '200.00']);

    Sanctum::actingAs($userA);
    $holdResponse = $this->withHeaders(['Idempotency-Key' => 'hold-a-1'])
        ->postJson("/api/v1/showtimes/{$showtime->id}/hold", [
            'seat_ids' => [$seat1->id],
        ])
        ->assertCreated()
        ->assertJsonPath('data.status', BookingStatus::Held->value);

    $bookingUuid = $holdResponse->json('data.uuid');

    // محاولة مستخدم آخر حجز نفس المقعد أثناء فترة الـ Hold يجب أن تُرفض بـ 409
    Sanctum::actingAs($userB);
    $this->postJson("/api/v1/showtimes/{$showtime->id}/hold", [
        'seat_ids' => [$seat1->id],
    ])->assertStatus(409);

    // تأكيد الحجز وخصم 100.00 من رصيد userA
    Sanctum::actingAs($userA);
    $this->withHeaders(['Idempotency-Key' => 'confirm-a-1'])
        ->postJson("/api/v1/bookings/{$bookingUuid}/confirm")
        ->assertOk()
        ->assertJsonPath('data.status', BookingStatus::Confirmed->value);

    expect($userA->fresh()->credit_balance)->toBe('100.00');

    // إلغاء الحجز قبل الحفلة بـ 6 ساعات -> استرداد 100%
    $this->withHeaders(['Idempotency-Key' => 'cancel-a-1'])
        ->patchJson("/api/v1/bookings/{$bookingUuid}/cancel")
        ->assertOk()
        ->assertJsonPath('data.status', BookingStatus::Cancelled->value)
        ->assertJsonPath('data.refunded_amount', '100.00');

    expect($userA->fresh()->credit_balance)->toBe('200.00');

    $booking = Booking::query()->where('uuid', $bookingUuid)->firstOrFail();
    expect($booking->status)->toBe(BookingStatus::Cancelled);

    Carbon::setTestNow();
});