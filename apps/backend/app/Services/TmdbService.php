<?php

declare(strict_types=1);

namespace App\Services;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class TmdbService
{
    public function isConfigured(): bool
    {
        return filled(config('services.tmdb.api_key')) || filled(config('services.tmdb.bearer_token'));
    }

    /**
     * Fetch a page of currently playing movies from TMDB.
     *
     * @return array<string, mixed>
     */
    public function nowPlaying(int $page = 1, string $language = 'en-US'): array
    {
        return $this->get('/movie/now_playing', [
            'page' => $page,
            'language' => $language,
        ]);
    }

    /**
     * Fetch a page of upcoming movies from TMDB.
     *
     * @return array<string, mixed>
     */
    public function upcoming(int $page = 1, string $language = 'en-US'): array
    {
        return $this->get('/movie/upcoming', [
            'page' => $page,
            'language' => $language,
        ]);
    }

    /**
     * Fetch full movie details including runtime, credits cast, and videos in one request.
     *
     * @return array<string, mixed>
     */
    public function movieDetails(int $tmdbId, string $language = 'en-US'): array
    {
        return $this->get("/movie/{$tmdbId}", [
            'language' => $language,
            'append_to_response' => 'credits,videos',
        ]);
    }

    /**
     * Extract the best YouTube trailer or teaser URL from a TMDB movie details payload.
     *
     * @param  array<string, mixed>  $details
     */
    public function extractTrailerUrl(array $details): ?string
    {
        $videos = collect($details['videos']['results'] ?? [])
            ->filter(fn (array $video): bool => ($video['site'] ?? '') === 'YouTube' && filled($video['key'] ?? null));

        if ($videos->isEmpty()) {
            return null;
        }

        $preferred = $videos->first(fn (array $video): bool => ($video['type'] ?? '') === 'Trailer' && ($video['official'] ?? false) === true)
            ?? $videos->first(fn (array $video): bool => ($video['type'] ?? '') === 'Trailer')
            ?? $videos->first(fn (array $video): bool => ($video['type'] ?? '') === 'Teaser')
            ?? $videos->first();

        $key = $preferred['key'] ?? null;

        return filled($key) ? "https://www.youtube.com/watch?v={$key}" : null;
    }

    public function imageUrl(?string $path, string $size = 'w500'): ?string
    {
        if (blank($path)) {
            return null;
        }

        $configuredBase = rtrim((string) config('services.tmdb.image_base_url', 'https://image.tmdb.org/t/p/w500'), '/');
        $rootBase = preg_replace('#/(w\d+|original)$#', '', $configuredBase) ?: $configuredBase;
        $normalizedPath = '/'.ltrim($path, '/');

        return "{$rootBase}/{$size}{$normalizedPath}";
    }

    /**
     * @param  array<string, scalar>  $query
     * @return array<string, mixed>
     */
    protected function get(string $endpoint, array $query = []): array
    {
        if (! $this->isConfigured()) {
            throw new RuntimeException('TMDB_API_KEY or TMDB_BEARER_TOKEN is not configured.');
        }

        $apiKey = trim((string) config('services.tmdb.api_key', ''));
        if ($apiKey !== '' && ! $this->looksLikeJwt($apiKey)) {
            $query['api_key'] = $apiKey;
        }

        $response = $this->client()->get($endpoint, $query);
        $response->throw();

        return $response->json() ?? [];
    }

    protected function client(): PendingRequest
    {
        $baseUrl = rtrim((string) config('services.tmdb.base_url', 'https://api.themoviedb.org/3'), '/');
        $request = Http::baseUrl($baseUrl)
            ->acceptJson()
            ->timeout(15);

        $bearerToken = trim((string) config('services.tmdb.bearer_token', ''));
        $apiKey = trim((string) config('services.tmdb.api_key', ''));

        if ($bearerToken !== '') {
            $request = $request->withToken($bearerToken);
        } elseif ($this->looksLikeJwt($apiKey)) {
            $request = $request->withToken($apiKey);
        }

        return $request;
    }

    protected function looksLikeJwt(string $value): bool
    {
        return str_starts_with($value, 'eyJ') && substr_count($value, '.') >= 2;
    }
}
