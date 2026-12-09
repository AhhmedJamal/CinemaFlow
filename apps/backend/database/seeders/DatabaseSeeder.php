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

        $hallImax = Hall::query()->updateOrCreate(
            ['cinema_id' => $cinema->id, 'name' => 'Hall 1 - IMAX'],
            [
                'rows_count' => 4,
                'cols_count' => 6,
            ]
        );

        $hallVip = Hall::query()->updateOrCreate(
            ['cinema_id' => $cinema->id, 'name' => 'Hall 2 - VIP Lounge'],
            [
                'rows_count' => 3,
                'cols_count' => 4,
            ]
        );

        $imaxSeats = $this->ensureHallSeats($hallImax, [
            'A' => SeatType::Standard,
            'B' => SeatType::Standard,
            'C' => SeatType::Vip,
            'D' => SeatType::Couple,
        ], 6);

        $vipSeats = $this->ensureHallSeats($hallVip, [
            'A' => SeatType::Standard,
            'B' => SeatType::Vip,
            'C' => SeatType::Couple,
        ], 4);

        $moviesCatalog = [
            [
                'tmdb_id' => 157336,
                'slug' => 'interstellar-imax',
                'title' => 'Interstellar',
                'synopsis' => 'فريق من المستكشفين يسافر عبر ثقب دودي في الفضاء في محاولة لضمان بقاء البشرية.',
                'duration_minutes' => 169,
                'rating' => 8.7,
                'poster_url' => 'https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
                'backdrop_url' => 'https://image.tmdb.org/t/p/w780/rAiYTfKGqDCRIIqo664sY9XZIvQ.jpg',
                'trailer_url' => 'https://www.youtube.com/watch?v=zSWdZVtXT7E',
                'stream_url' => null,
                'release_date' => '2014-11-07',
                'is_now_showing' => true,
                'cast' => [
                    ['name' => 'Matthew McConaughey', 'character' => 'Cooper'],
                    ['name' => 'Anne Hathaway', 'character' => 'Brand'],
                    ['name' => 'Jessica Chastain', 'character' => 'Murph'],
                ],
            ],
            [
                'tmdb_id' => 569094,
                'slug' => 'spider-man-across-the-spider-verse',
                'title' => 'Spider-Man: Across the Spider-Verse',
                'synopsis' => 'ينطلق مايلز موراليس في مغامرة عبر الأكوان المتعددة مع جوين ستيسي وفريق من أبطال العنكبوت.',
                'duration_minutes' => 140,
                'rating' => 8.6,
                'poster_url' => 'https://image.tmdb.org/t/p/w500/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg',
                'backdrop_url' => 'https://image.tmdb.org/t/p/w780/4HodYYKEIsGOdinkGi2Ucz6X9i0.jpg',
                'trailer_url' => 'https://www.youtube.com/watch?v=cqGjhVJWtEg',
                'stream_url' => null,
                'release_date' => '2023-06-02',
                'is_now_showing' => true,
                'cast' => [
                    ['name' => 'Shameik Moore', 'character' => 'Miles Morales'],
                    ['name' => 'Hailee Steinfeld', 'character' => 'Gwen Stacy'],
                    ['name' => 'Oscar Isaac', 'character' => 'Miguel O\'Hara'],
                ],
            ],
            [
                'tmdb_id' => 447365,
                'slug' => 'guardians-of-the-galaxy-vol-3',
                'title' => 'Guardians of the Galaxy Vol. 3',
                'synopsis' => 'يخوض حراس المجرة مهمة أخيرة خطيرة لحماية روكيت وإنقاذ الكون.',
                'duration_minutes' => 150,
                'rating' => 8.0,
                'poster_url' => 'https://image.tmdb.org/t/p/w500/r2J02Z2OpNTctfOSN1Ydgii51I3.jpg',
                'backdrop_url' => 'https://image.tmdb.org/t/p/w780/5YZbUmjbMa3ClvSW1Wj3D6XGolb.jpg',
                'trailer_url' => 'https://www.youtube.com/watch?v=u3V5KDHRQvk',
                'stream_url' => null,
                'release_date' => '2023-05-05',
                'is_now_showing' => true,
                'cast' => [
                    ['name' => 'Chris Pratt', 'character' => 'Peter Quill'],
                    ['name' => 'Zoe Saldaña', 'character' => 'Gamora'],
                    ['name' => 'Dave Bautista', 'character' => 'Drax'],
                ],
            ],
            [
                'tmdb_id' => 916224,
                'slug' => 'suzume',
                'title' => 'Suzume',
                'synopsis' => 'رحلة شابة عبر اليابان لإغلاق أبواب غامضة تسبب الكوارث في عالمها.',
                'duration_minutes' => 122,
                'rating' => 7.9,
                'poster_url' => 'https://image.tmdb.org/t/p/w500/yStW1TXF5s7T2PNq73S8lO5G8E1.jpg',
                'backdrop_url' => 'https://image.tmdb.org/t/p/w780/61sbyO47yJFjcU455gF9m5r758l.jpg',
                'trailer_url' => 'https://www.youtube.com/watch?v=g0JMPkn7Wuo',
                'stream_url' => null,
                'release_date' => '2022-11-11',
                'is_now_showing' => true,
                'cast' => [
                    ['name' => 'Nanoka Hara', 'character' => 'Suzume Iwato'],
                    ['name' => 'Hokuto Matsumura', 'character' => 'Souta Munakata'],
                ],
            ],
            [
                'tmdb_id' => 693134,
                'slug' => 'dune-part-two',
                'title' => 'Dune: Part Two',
                'synopsis' => 'يتحد بول أتريدس مع تشاني والفريمن للانتقام من المتآمرين ضد عائلته.',
                'duration_minutes' => 166,
                'rating' => 8.3,
                'poster_url' => 'https://image.tmdb.org/t/p/w500/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg',
                'backdrop_url' => 'https://image.tmdb.org/t/p/w780/xOMo8BRK7PfcJv9JCnx7s5hj0PX.jpg',
                'trailer_url' => 'https://www.youtube.com/watch?v=Way9Dexny3w',
                'stream_url' => null,
                'release_date' => '2024-03-01',
                'is_now_showing' => true,
                'cast' => [
                    ['name' => 'Timothée Chalamet', 'character' => 'Paul Atreides'],
                    ['name' => 'Zendaya', 'character' => 'Chani'],
                    ['name' => 'Rebecca Ferguson', 'character' => 'Jessica'],
                ],
            ],
            [
                'tmdb_id' => 872585,
                'slug' => 'oppenheimer',
                'title' => 'Oppenheimer',
                'synopsis' => 'قصة العالم جيه روبرت أوبنهايمر ودوره في تطوير أول سلاح نووي.',
                'duration_minutes' => 181,
                'rating' => 8.1,
                'poster_url' => 'https://image.tmdb.org/t/p/w500/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg',
                'backdrop_url' => 'https://image.tmdb.org/t/p/w780/fm6KqXpk3M2HVveHwCrBSSBaO0V.jpg',
                'trailer_url' => 'https://www.youtube.com/watch?v=uYPbbksJxIg',
                'release_date' => '2023-07-21',
                'is_now_showing' => false,
                'cast' => [
                    ['name' => 'Cillian Murphy', 'character' => 'J. Robert Oppenheimer'],
                    ['name' => 'Emily Blunt', 'character' => 'Kitty Oppenheimer'],
                ],
            ],
            [
                'tmdb_id' => 155,
                'slug' => 'the-dark-knight',
                'title' => 'The Dark Knight',
                'synopsis' => 'يواجه باتمان التحدي الأكبر أمام الفوضى التي ينشرها الجوكر في مدينة جوثام.',
                'duration_minutes' => 152,
                'rating' => 8.5,
                'poster_url' => 'https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg',
                'backdrop_url' => 'https://image.tmdb.org/t/p/w780/dqK9Hag1054tghRQSqLSfrkvQnA.jpg',
                'trailer_url' => 'https://www.youtube.com/watch?v=EXeTwQWrcwY',
                'release_date' => '2008-07-18',
                'is_now_showing' => false,
                'cast' => [
                    ['name' => 'Christian Bale', 'character' => 'Bruce Wayne'],
                    ['name' => 'Heath Ledger', 'character' => 'Joker'],
                ],
            ],
            [
                'tmdb_id' => 27205,
                'slug' => 'inception',
                'title' => 'Inception',
                'synopsis' => 'لص متخصص في سرقة الأسرار من داخل العقل الباطن عبر تقنية مشاركة الأحلام.',
                'duration_minutes' => 148,
                'rating' => 8.4,
                'poster_url' => 'https://image.tmdb.org/t/p/w500/ljsZTbVsrQSqZgWeep2B1QiDKuh.jpg',
                'backdrop_url' => 'https://image.tmdb.org/t/p/w780/8ZTVqvKDQ8emSGUEMjsS4yHAwrp.jpg',
                'trailer_url' => 'https://www.youtube.com/watch?v=YoHD9XEInc0',
                'release_date' => '2010-07-16',
                'is_now_showing' => false,
                'cast' => [
                    ['name' => 'Leonardo DiCaprio', 'character' => 'Cobb'],
                    ['name' => 'Joseph Gordon-Levitt', 'character' => 'Arthur'],
                ],
            ],
        ];

        $showtimeIdCounter = 1;

        foreach ($moviesCatalog as $movieData) {
            $movie = Movie::query()
                ->where('tmdb_id', $movieData['tmdb_id'])
                ->orWhere('slug', $movieData['slug'])
                ->first();

            if ($movie !== null) {
                $movie->update($movieData);
            } else {
                $movie = Movie::query()->create($movieData);
            }

            if (! $movieData['is_now_showing']) {
                continue;
            }

            $slots = [
                ['hall' => $hallImax, 'seats' => $imaxSeats, 'hours' => 4, 'base_price' => '100.00'],
                ['hall' => $hallVip, 'seats' => $vipSeats, 'hours' => 7, 'base_price' => '130.00'],
            ];

            foreach ($slots as $slot) {
                $showtime = Showtime::query()->updateOrCreate(
                    ['id' => $showtimeIdCounter],
                    [
                        'movie_id' => $movie->id,
                        'hall_id' => $slot['hall']->id,
                        'starts_at' => now()->addHours($slot['hours']),
                        'base_price' => $slot['base_price'],
                        'vip_multiplier' => '1.50',
                        'couple_multiplier' => '1.80',
                        'status' => 'scheduled',
                    ]
                );

                foreach ($slot['seats'] as $seat) {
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

                $showtimeIdCounter++;
            }
        }
    }

    /**
     * @param  array<string, SeatType>  $rows
     * @return list<Seat>
     */
    private function ensureHallSeats(Hall $hall, array $rows, int $cols): array
    {
        $created = [];

        foreach ($rows as $rowLabel => $seatType) {
            for ($seatNumber = 1; $seatNumber <= $cols; $seatNumber++) {
                $created[] = Seat::query()->updateOrCreate(
                    [
                        'hall_id' => $hall->id,
                        'row_label' => $rowLabel,
                        'seat_number' => $seatNumber,
                    ],
                    [
                        'seat_type' => $seatType,
                    ]
                );
            }
        }

        return $created;
    }
}
