<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\SeatType;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Seat extends Model
{
    use HasFactory;

    protected $fillable = [
        'hall_id',
        'row_label',
        'seat_number',
        'seat_type',
    ];

    protected function casts(): array
    {
        return [
            'seat_number' => 'integer',
            'seat_type' => SeatType::class,
        ];
    }

    public function hall(): BelongsTo
    {
        return $this->belongsTo(Hall::class);
    }

    public function showtimeSeats(): HasMany
    {
        return $this->hasMany(ShowtimeSeat::class);
    }
}
