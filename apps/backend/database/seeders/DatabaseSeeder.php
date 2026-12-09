<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\SeatType;
use App\Enums\ShowtimeSeatStatus;
use App\Enums\UserRole;
use App\Models\Cinema;
use App\Models\Hall;
use App\Models\Movie;
use App\Models\Seat;
use App\Models\Showtime;
use App\Models\ShowtimeSeat;
use App\Models\User;
use App\Services\PricingService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $pricingService = app(PricingService::class);

        User::query()->updateOrCreate(
            ['email' => 'test@cinemaflow.com'],
            [
                'name' => 'Gemy Test',
                'password' => Hash::make('password123'),
                'role' => UserRole::Customer,
                'credit_balance' => '500.00',
            ]
        );

        User::query()->updateOrCreate(
            ['email' => 'staff@cinemaflow.com'],
            [
                'name' => 'Cinema Staff',
                'password' => Hash::make('password123'),
                'role' => UserRole::Staff,
                'credit_balance' => '0.00',
            ]
        );

        $cinema = Cinema::query()->updateOrCreate(
            ['name' => 'CinemaFlow Mansoura'],
            [
                'city' => 'Mansoura',
                'address' => 'El Mashaya Street, Mansoura',
                'is_active' => true,
            ]
        );

        $hall = Hall::query()->updateOrCreate(
            ['cinema_id' => $cinema->id, 'name' => 'Hall 1 - IMAX'],
            [
                'rows_count' => 3,
                'cols_count' => 4,
            ]
        );

        $movie = Movie::query()->updateOrCreate(
            ['slug' => 'interstellar-imax'],
            [
                'title' => 'Interstellar IMAX',
                'synopsis' => 'فريق من المستكشفين يسافر عبر ثقب دودي في الفضاء لإنقاذ البشرية.',
                'duration_minutes' => 169,
                'rating' => 8.7,
                'poster_url' => 'https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
                'is_now_showing' => true,
            ]
        );

        $showtime = Showtime::query()->updateOrCreate(
            ['id' => 1],
            [
                'movie_id' => $movie->id,
                'hall_id' => $hall->id,
                'starts_at' => now()->addHours(5),
                'base_price' => '100.00',
                'vip_multiplier' => '1.50',
                'couple_multiplier' => '1.80',
                'status' => 'scheduled',
            ]
        );

        $rows = [
            'A' => SeatType::Standard,
            'B' => SeatType::Vip,
            'C' => SeatType::Couple,
        ];

        foreach ($rows as $rowLabel => $seatType) {
            for ($seatNumber = 1; $seatNumber <= 4; $seatNumber++) {
                $seat = Seat::query()->updateOrCreate(
                    [
                        'hall_id' => $hall->id,
                        'row_label' => $rowLabel,
                        'seat_number' => $seatNumber,
                    ],
                    [
                        'seat_type' => $seatType,
                    ]
                );

                ShowtimeSeat::query()->updateOrCreate(
                    [
                        'showtime_id' => $showtime->id,
                        'seat_id' => $seat->id,
                    ],
                    [
                        'price' => $pricingService->calculateSeatPrice($showtime, $seat),
                        'status' => ShowtimeSeatStatus::Available,
                        'booking_id' => null,
                        'held_until' => null,
                    ]
                );
            }
        }
    }
}