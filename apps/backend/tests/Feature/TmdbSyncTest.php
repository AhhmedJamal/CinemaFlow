<?php

declare(strict_types=1);

use App\Enums\SeatType;
use App\Models\Cinema;
use App\Models\Hall;
use App\Models\Movie;
use App\Models\Seat;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

test('tmdb sync command imports all now playing and upcoming movies with showtimes', function (): void {
    config()->set('services.tmdb.api_key', 'test-tmdb-key');

    $cinema = Cinema::query()->create([
        'name' => 'CinemaFlow Test',
        'city' => 'Mansoura',
        'address' => 'Main St',
        'is_active' => true,
    ]);

    $hall = Hall::query()->create([
        'cinema_id' => $cinema->id,
        'name' => 'Hall 1',
        'rows_count' => 1,
        'cols_count' => 2,
    ]);

    Seat::query()->create([
        'hall_id' => $hall->id,
        'row_label' => 'A',
        'seat_number' => 1,
        'seat_type' => SeatType::Standard,
    ]);

    Http::fake([
        'api.themoviedb.org/3/movie/now_playing*' => Http::response([
            'results' => [
                ['id' => 101, 'title' => 'Now Movie One', 'overview' => 'First', 'poster_path' => '/p1.jpg', 'backdrop_path' => '/b1.jpg', 'vote_average' => 8.4, 'release_date' => '2026-01-10'],
                ['id' => 102, 'title' => 'Now Movie Two', 'overview' => 'Second', 'poster_path' => '/p2.jpg', 'backdrop_path' => '/b2.jpg', 'vote_average' => 7.9, 'release_date' => '2026-01-12'],
            ],
        ]),
        'api.themoviedb.org/3/movie/upcoming*' => Http::response([
            'results' => [
                ['id' => 201, 'title' => 'Soon Movie One', 'overview' => 'Upcoming', 'poster_path' => '/p3.jpg', 'backdrop_path' => '/b3.jpg', 'vote_average' => 8.1, 'release_date' => '2026-06-01'],
            ],
        ]),
        'api.themoviedb.org/3/movie/101*' => Http::response([
            'id' => 101,
            'title' => 'Now Movie One',
            'overview' => 'First',
            'poster_path' => '/p1.jpg',
            'backdrop_path' => '/b1.jpg',
            'runtime' => 135,
            'vote_average' => 8.4,
            'release_date' => '2026-01-10',
            'credits' => [
                'cast' => [
                    ['name' => 'Actor A', 'character' => 'Hero', 'profile_path' => '/a1.jpg'],
                ],
            ],
            'videos' => [
                'results' => [
                    ['site' => 'YouTube', 'type' => 'Trailer', 'official' => true, 'key' => 'dQw4w9WgXcQ'],
                ],
            ],
        ]),
        'api.themoviedb.org/3/movie/102*' => Http::response([
            'id' => 102,
            'title' => 'Now Movie Two',
            'overview' => 'Second',
            'poster_path' => '/p2.jpg',
            'backdrop_path' => '/b2.jpg',
            'runtime' => 118,
            'vote_average' => 7.9,
            'release_date' => '2026-01-12',
            'credits' => ['cast' => []],
        ]),
        'api.themoviedb.org/3/movie/201*' => Http::response([
            'id' => 201,
            'title' => 'Soon Movie One',
            'overview' => 'Upcoming',
            'poster_path' => '/p3.jpg',
            'backdrop_path' => '/b3.jpg',
            'runtime' => 145,
            'vote_average' => 8.1,
            'release_date' => '2026-06-01',
            'credits' => ['cast' => []],
        ]),
    ]);

    $this->artisan('tmdb:sync-movies --pages=1')
        ->assertSuccessful();

    $firstMovie = Movie::query()->where('tmdb_id', 101)->firstOrFail();

    expect(Movie::query()->count())->toBe(3)
        ->and(Movie::query()->where('is_now_showing', true)->count())->toBe(2)
        ->and(Movie::query()->where('is_now_showing', false)->count())->toBe(1)
        ->and($firstMovie->poster_url)->toBe('https://image.tmdb.org/t/p/w500/p1.jpg')
        ->and($firstMovie->backdrop_url)->toBe('https://image.tmdb.org/t/p/w780/b1.jpg')
        ->and($firstMovie->trailer_url)->toBe('https://www.youtube.com/watch?v=dQw4w9WgXcQ');

    $user = User::factory()->create();
    Sanctum::actingAs($user);

    $this->getJson('/api/v1/movies?tab=now_showing')
        ->assertOk()
        ->assertJsonCount(2, 'data');

    $this->getJson('/api/v1/movies?tab=coming_soon')
        ->assertOk()
        ->assertJsonCount(1, 'data');
});
