<?php

declare(strict_types=1);

namespace App\Http\Resources\Api\V1;

use App\Models\Booking;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Booking */
class BookingResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'uuid' => $this->uuid,
            'checkin_code' => $this->checkin_code,
            'status' => $this->status?->value,
            'total_amount' => (string) $this->total_amount,
            'refunded_amount' => (string) $this->refunded_amount,
            'held_until' => $this->held_until?->toIso8601String(),
            'confirmed_at' => $this->confirmed_at?->toIso8601String(),
            'cancelled_at' => $this->cancelled_at?->toIso8601String(),
            'checked_in_at' => $this->checked_in_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'showtime' => $this->whenLoaded('showtime', fn () => [
                'id' => $this->showtime->id,
                'starts_at' => $this->showtime->starts_at?->toIso8601String(),
                'movie_title' => $this->showtime->movie?->title,
                'poster_url' => $this->showtime->movie?->poster_url,
                'hall_name' => $this->showtime->hall?->name,
                'cinema_name' => $this->showtime->hall?->cinema?->name,
            ]),
            'seats' => ShowtimeSeatResource::collection($this->whenLoaded('seats')),
        ];
    }
}