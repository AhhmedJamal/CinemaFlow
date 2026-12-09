<?php

declare(strict_types=1);

use App\Enums\SeatType;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('seats', function (Blueprint $table) {
            $table->id();
            $table->foreignId('hall_id')->constrained('halls')->cascadeOnDelete();
            $table->string('row_label', 5);
            $table->unsignedSmallInteger('seat_number');
            $table->string('seat_type', 20)->default(SeatType::Standard->value);
            $table->timestamps();

            $table->unique(['hall_id', 'row_label', 'seat_number']);
            $table->index(['hall_id', 'seat_type']);
        });

        Schema::create('movies', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('slug')->unique();
            $table->text('synopsis');
            $table->string('poster_url')->nullable();
            $table->string('backdrop_url')->nullable();
            $table->unsignedSmallInteger('duration_minutes');
            $table->decimal('rating', 3, 1)->default(0.0);
            $table->json('cast')->nullable();
            $table->date('release_date')->nullable();
            $table->boolean('is_now_showing')->default(false);
            $table->timestamps();

            $table->index(['is_now_showing', 'release_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('movies');
        Schema::dropIfExists('seats');
    }
};