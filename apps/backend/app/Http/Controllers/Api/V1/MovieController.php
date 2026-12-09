<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Movie;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MovieController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $tab = $request->query('tab', 'now_showing');
        $isNowShowing = $tab !== 'coming_soon';

        $movies = Movie::query()
            ->where('is_now_showing', $isNowShowing)
            ->with(['showtimes' => function ($query): void {
                $query->where('starts_at', '>=', now())
                    ->with('hall.cinema')
                    ->orderBy('starts_at');
            }])
            ->get();

        return response()->json([
            'data' => $movies,
        ]);
    }

    public function show(Movie $movie): JsonResponse
    {
        $movie->load(['showtimes' => function ($query): void {
            $query->where('starts_at', '>=', now())
                ->with('hall.cinema')
                ->orderBy('starts_at');
        }]);

        return response()->json([
            'data' => $movie,
        ]);
    }
}