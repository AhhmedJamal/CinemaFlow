<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Actions\CancelBookingAction;
use App\Actions\ConfirmBookingAction;
use App\Actions\HoldSeatsAction;
use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\BookingResource;
use App\Models\Booking;
use App\Models\Showtime;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Str;
use RuntimeException;

class BookingController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $bookings = Booking::query()
            ->where('user_id', $request->user()->id)
            ->with(['seats.seat', 'showtime.movie', 'showtime.hall.cinema'])
            ->latest()
            ->paginate(15);

        return BookingResource::collection($bookings);
    }

    public function show(Request $request, Booking $booking): BookingResource
    {
        abort_unless($booking->user_id === $request->user()->id, 403);

        $booking->load(['seats.seat', 'showtime.movie', 'showtime.hall.cinema']);

        return new BookingResource($booking);
    }

    public function hold(
        Request $request,
        Showtime $showtime,
        HoldSeatsAction $holdSeatsAction,
    ): JsonResponse {
        $validated = $request->validate([
            'seat_ids' => ['required', 'array', 'min:1'],
            'seat_ids.*' => ['integer', 'distinct'],
        ]);

        try {
            $booking = $holdSeatsAction->execute(
                user: $request->user(),
                showtime: $showtime,
                seatIds: $validated['seat_ids'],
            );
        } catch (RuntimeException $exception) {
            return response()->json([
                'message' => $exception->getMessage(),
            ], 409);
        }

        return (new BookingResource($booking))
            ->response()
            ->setStatusCode(201);
    }

    public function confirm(
        Request $request,
        Booking $booking,
        ConfirmBookingAction $confirmBookingAction,
    ): JsonResponse {
        $idempotencyKey = (string) ($request->header('Idempotency-Key') ?: Str::uuid());

        try {
            $confirmedBooking = $confirmBookingAction->execute(
                user: $request->user(),
                booking: $booking,
                idempotencyKey: $idempotencyKey,
            );
        } catch (RuntimeException $exception) {
            return response()->json([
                'message' => $exception->getMessage(),
            ], 422);
        }

        return (new BookingResource($confirmedBooking))
            ->response()
            ->setStatusCode(200);
    }

    public function cancel(
        Request $request,
        Booking $booking,
        CancelBookingAction $cancelBookingAction,
    ): JsonResponse {
        $idempotencyKey = (string) ($request->header('Idempotency-Key') ?: Str::uuid());

        try {
            $cancelledBooking = $cancelBookingAction->execute(
                user: $request->user(),
                booking: $booking,
                idempotencyKey: $idempotencyKey,
            );
        } catch (RuntimeException $exception) {
            return response()->json([
                'message' => $exception->getMessage(),
            ], 422);
        }

        return (new BookingResource($cancelledBooking))
            ->response()
            ->setStatusCode(200);
    }
}
