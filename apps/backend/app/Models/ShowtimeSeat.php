<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\ShowtimeSeatStatus;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ShowtimeSeat extends Model
{
    use HasFactory;

    protected $fillable = [
        'showtime_id',
        'seat_id',
        'booking_id',
        'price',
        'status',
        'held_until',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'decimal:2',
            'status' => ShowtimeSeatStatus::class,
            'held_until' => 'datetime',
        ];
    }

    public function isHoldExpired(): bool
    {
        return $this->status === ShowtimeSeatStatus::Held
            && $this->held_until !== null
            && $this->held_until->isPast();
    }

    public function showtime(): BelongsTo
    {
        return $this->belongsTo(Showtime::class);
    }

    public function seat(): BelongsTo
    {
        return $this->belongsTo(Seat::class);
    }

    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class);
    }
}