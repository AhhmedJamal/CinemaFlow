<?php

declare(strict_types=1);

namespace App\Http\Resources\Api\V1;

use App\Models\ShowtimeSeat;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin ShowtimeSeat */
class ShowtimeSeatResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'seat_id' => $this->seat_id,
            'row_label' => $this->seat?->row_label,
            'seat_number' => $this->seat?->seat_number,
            'seat_type' => $this->seat?->seat_type?->value,
            'seat_type_label' => $this->seat?->seat_type?->label(),
            'price' => (string) $this->price,
            'status' => $this->status?->value,
            'held_until' => $this->held_until?->toIso8601String(),
        ];
    }
}