<?php

declare(strict_types=1);

use App\Enums\ShowtimeSeatStatus;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('showtimes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('movie_id')->constrained('movies')->cascadeOnDelete();
            $table->foreignId('hall_id')->constrained('halls')->cascadeOnDelete();
            $table->timestampTz('starts_at');
            $table->decimal('base_price', 10, 2);
            $table->decimal('vip_multiplier', 4, 2)->default(1.50);
            $table->decimal('couple_multiplier', 4, 2)->default(1.80);
            $table->string('status', 20)->default('scheduled');
            $table->timestamps();

            $table->index(['hall_id', 'starts_at']);
            $table->index(['movie_id', 'status', 'starts_at']);
        });

        Schema::create('showtime_seats', function (Blueprint $table) {
            $table->id();
            $table->foreignId('showtime_id')->constrained('showtimes')->cascadeOnDelete();
            $table->foreignId('seat_id')->constrained('seats')->cascadeOnDelete();
            $table->unsignedBigInteger('booking_id')->nullable();
            $table->decimal('price', 10, 2);
            $table->string('status', 20)->default(ShowtimeSeatStatus::Available->value);
            $table->timestampTz('held_until')->nullable();
            $table->timestamps();

            $table->unique(['showtime_id', 'seat_id']);
            $table->index(['showtime_id', 'status']);
            $table->index(['status', 'held_until']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('showtime_seats');
        Schema::dropIfExists('showtimes');
    }
};