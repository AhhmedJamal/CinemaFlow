<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\ShowtimeSeatResource;
use App\Models\Showtime;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class ShowtimeSeatController extends Controller
{
    public function index(Showtime $showtime): AnonymousResourceCollection
    {
        $seats = $showtime->showtimeSeats()
            ->with('seat')
            ->orderBy('id')
            ->get();

        return ShowtimeSeatResource::collection($seats);
    }
}