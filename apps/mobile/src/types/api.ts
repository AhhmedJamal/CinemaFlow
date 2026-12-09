export type UserRole = 'customer' | 'staff' | 'admin';

export type SeatType = 'standard' | 'vip' | 'couple';

export type ShowtimeSeatStatus = 'available' | 'held' | 'booked';

export type BookingStatus = 'held' | 'confirmed' | 'cancelled' | 'expired';

export type TransactionType =
  | 'deposit'
  | 'booking_debit'
  | 'cancellation_refund'
  | 'admin_adjustment';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  credit_balance: string;
}

export interface Cinema {
  id: number;
  name: string;
  city: string;
  address: string;
  is_active: boolean;
}

export interface Hall {
  id: number;
  cinema_id: number;
  name: string;
  rows_count: number;
  cols_count: number;
  cinema?: Cinema;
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
  hall?: Hall;
}

export interface CastMember {
  name: string;
  character?: string;
  profile_url?: string | null;
}

export interface Movie {
  id: number;
  tmdb_id?: number | null;
  title: string;
  slug: string;
  synopsis: string | null;
  poster_url: string | null;
  backdrop_url: string | null;
  trailer_url?: string | null;
  stream_url?: string | null;
  duration_minutes: number;
  rating: string | number | null;
  cast: Array<string | CastMember> | null;
  release_date: string | null;
  is_now_showing: boolean;
  showtimes?: Showtime[];
}

export interface ShowtimeSeat {
  id: number;
  seat_id: number;
  row_label: string;
  seat_number: number;
  seat_type: SeatType;
  seat_type_label?: string;
  price: string;
  status: ShowtimeSeatStatus;
  held_until: string | null;
}

export interface BookingShowtimeSummary {
  id: number;
  starts_at: string;
  movie_title: string | null;
  poster_url: string | null;
  hall_name: string | null;
  cinema_name: string | null;
}

export interface Booking {
  uuid: string;
  checkin_code: string;
  status: BookingStatus;
  total_amount: string;
  refunded_amount: string;
  held_until: string | null;
  confirmed_at: string | null;
  cancelled_at: string | null;
  checked_in_at: string | null;
  created_at: string | null;
  showtime?: BookingShowtimeSummary;
  seats?: ShowtimeSeat[];
}

export interface CreditTransaction {
  id: number;
  booking_id: number | null;
  type: TransactionType;
  amount: string;
  balance_after: string;
  description: string | null;
  created_at: string;
}

export interface WalletResponse {
  credit_balance: string;
  transactions: {
    data: CreditTransaction[];
    current_page: number;
    last_page: number;
    total: number;
  };
}
