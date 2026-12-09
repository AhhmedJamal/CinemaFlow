export type UserRole = 'customer' | 'staff' | 'admin';

export type SeatType = 'standard' | 'vip' | 'couple';

export type ShowtimeSeatStatus = 'available' | 'held' | 'booked';

export type BookingStatus = 'held' | 'confirmed' | 'cancelled' | 'expired';

export type TransactionType = 'deposit' | 'booking_debit' | 'cancellation_refund' | 'admin_adjustment';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  credit_balance: string;
}

export interface Movie {
  id: number;
  title: string;
  slug: string;
  synopsis: string | null;
  poster_url: string | null;
  backdrop_url: string | null;
  duration_minutes: number;
  rating: string | null;
  cast: string[];
  release_date: string | null;
  is_now_showing: boolean;
}

export interface Showtime {
  id: number;
  movie_id: number;
  hall_id: number;
  starts_at: string;
  base_price: string;
  vip_multiplier: string;
  couple_multiplier: string;
  status: 'scheduled' | 'cancelled' | 'completed';
}

export interface ShowtimeSeat {
  id: number;
  showtime_id: number;
  seat_id: number;
  row_label: string;
  seat_number: number;
  seat_type: SeatType;
  price: string;
  status: ShowtimeSeatStatus;
  held_until: string | null;
}

export interface Booking {
  id: number;
  uuid: string;
  checkin_code: string;
  showtime_id: number;
  status: BookingStatus;
  total_amount: string;
  refunded_amount: string;
  held_until: string | null;
  confirmed_at: string | null;
  cancelled_at: string | null;
  checked_in_at: string | null;
}
