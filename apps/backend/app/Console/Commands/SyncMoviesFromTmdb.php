<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Enums\ShowtimeSeatStatus;
use App\Models\Hall;
use App\Models\Movie;
use App\Models\Showtime;
use App\Models\ShowtimeSeat;
use App\Services\PricingService;
use App\Services\TmdbService;
use Illuminate\Console\Command;
use Illuminate\Support\Str;
use Throwable;

class SyncMoviesFromTmdb extends Command
{
    protected $signature = 'tmdb:sync-movies
        {--pages=2 : Number of TMDB pages to fetch for now_playing and upcoming}
        {--language=en-US : TMDB API language}';

    protected $description = 'Sync Now Showing and Upcoming movies from TMDB API into the local database.';

    public function handle(TmdbService $tmdb, PricingService $pricingService): int
    {
        if (! $tmdb->isConfigured()) {
            $this->error('TMDB_API_KEY or TMDB_BEARER_TOKEN is missing in .env.');

            return self::FAILURE;
        }

        $pages = max(1, (int) $this->option('pages'));
        $language = (string) $this->option('language');
        $syncedCount = 0;
        $seenTmdbIds = [];

        $categories = [
            'now_playing' => true,
            'upcoming' => false,
        ];

        $defaultHall = Hall::query()->with('seats')->first();

        foreach ($categories as $category => $isNowShowing) {
            for ($page = 1; $page <= $pages; $page++) {
                $payload = $category === 'now_playing'
                    ? $tmdb->nowPlaying($page, $language)
                    : $tmdb->upcoming($page, $language);

                $results = $payload['results'] ?? [];
                if ($results === []) {
                    break;
                }

                foreach ($results as $item) {
                    $tmdbId = (int) ($item['id'] ?? 0);
                    if ($tmdbId <= 0 || isset($seenTmdbIds[$tmdbId])) {
                        continue;
                    }

                    $seenTmdbIds[$tmdbId] = true;

                    try {
                        $details = $tmdb->movieDetails($tmdbId, $language);
                    } catch (Throwable $exception) {
                        $this->warn("Skipped TMDB #{$tmdbId}: {$exception->getMessage()}");

                        continue;
                    }

                    $title = (string) ($details['title'] ?? $item['title'] ?? "Movie {$tmdbId}");
                    $cast = collect($details['credits']['cast'] ?? [])
                        ->take(8)
                        ->map(fn (array $member): array => [
                            'name' => (string) ($member['name'] ?? ''),
                            'character' => (string) ($member['character'] ?? ''),
                            'profile_url' => $tmdb->imageUrl($member['profile_path'] ?? null, 'w185'),
                        ])
                        ->filter(fn (array $member): bool => $member['name'] !== '')
                        ->values()
                        ->all();

                    $movie = Movie::query()->updateOrCreate(
                        ['tmdb_id' => $tmdbId],
                        [
                            'title' => $title,
                            'slug' => Str::slug($title).'-'.$tmdbId,
                            'synopsis' => (string) ($details['overview'] ?? $item['overview'] ?? ''),
                            'poster_url' => $tmdb->imageUrl($details['poster_path'] ?? $item['poster_path'] ?? null, 'w500'),
                            'backdrop_url' => $tmdb->imageUrl($details['backdrop_path'] ?? $item['backdrop_path'] ?? null, 'w780'),
                            'trailer_url' => $tmdb->extractTrailerUrl($details),
                            'duration_minutes' => max(60, (int) ($details['runtime'] ?? 120)),
                            'rating' => round((float) ($details['vote_average'] ?? $item['vote_average'] ?? 0), 1),
                            'cast' => $cast,
                            'release_date' => $details['release_date'] ?? $item['release_date'] ?? null,
                            'is_now_showing' => $isNowShowing,
                        ]
                    );

                    if ($isNowShowing && $defaultHall !== null && $movie->showtimes()->where('starts_at', '>=', now())->doesntExist()) {
                        $this->seedShowtimesForMovie($movie, $defaultHall, $pricingService);
                    }

                    $syncedCount++;
                }
            }
        }

        $this->info("Synced {$syncedCount} movies from TMDB successfully.");

        return self::SUCCESS;
    }

    private function seedShowtimesForMovie(Movie $movie, Hall $hall, PricingService $pricingService): void
    {
        foreach ([4, 8] as $hoursAhead) {
            $showtime = Showtime::query()->create([
                'movie_id' => $movie->id,
                'hall_id' => $hall->id,
                'starts_at' => now()->addHours($hoursAhead),
                'base_price' => '100.00',
                'vip_multiplier' => '1.50',
                'couple_multiplier' => '1.80',
                'status' => 'scheduled',
            ]);

            foreach ($hall->seats as $seat) {
                ShowtimeSeat::query()->create([
                    'showtime_id' => $showtime->id,
                    'seat_id' => $seat->id,
                    'price' => $pricingService->calculateSeatPrice($showtime, $seat),
                    'status' => ShowtimeSeatStatus::Available,
                ]);
            }
        }
    }
}
