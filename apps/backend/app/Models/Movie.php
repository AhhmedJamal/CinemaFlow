<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Movie extends Model
{
    use HasFactory;

    protected $fillable = [
        'tmdb_id',
        'title',
        'slug',
        'synopsis',
        'poster_url',
        'backdrop_url',
        'trailer_url',
        'stream_url',
        'duration_minutes',
        'rating',
        'cast',
        'release_date',
        'is_now_showing',
    ];

    protected function casts(): array
    {
        return [
            'tmdb_id' => 'integer',
            'duration_minutes' => 'integer',
            'rating' => 'float',
            'cast' => 'array',
            'release_date' => 'date',
            'is_now_showing' => 'boolean',
        ];
    }

    public function showtimes(): HasMany
    {
        return $this->hasMany(Showtime::class);
    }
}
