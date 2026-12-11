const API = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://127.0.0.1:8000' : '');

export type User = { id: number; name: string; email: string; role: string };

export type EventItem = {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  starts_at: string;
  ticket_price: number;
  seats_available: number;
  reserved_seating?: boolean;
};

export type EventInput = Omit<EventItem, 'id'>;

export type Booking = {
  id: number;
  event_id: number;
  event_name?: string | null;
  event_starts_at?: string | null;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: string;
};

export type AuthResponse = { access_token: string; user: User };

export type Filters = {
  q: string;
  venue: string;
  category: string;
  min_price: string;
  max_price: string;
  start: string;
  end: string;
};

let token = localStorage.getItem('eventflow_token') || '';
let storedUser = readStoredUser();

function readStoredUser(): User | null {
  try {
    const raw = localStorage.getItem('eventflow_user');
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

export const getToken = () => token;
export const getStoredUser = () => storedUser;

export function setSession(nextToken: string, user: User) {
  token = nextToken;
  storedUser = user;
  localStorage.setItem('eventflow_token', token);
  localStorage.setItem('eventflow_user', JSON.stringify(user));
}

export function updateStoredUser(user: User) {
  storedUser = user;
  localStorage.setItem('eventflow_user', JSON.stringify(user));
}

export function clearSession() {
  token = '';
  storedUser = null;
  localStorage.removeItem('eventflow_token');
  localStorage.removeItem('eventflow_user');
}

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  let body: unknown = null;
  if (response.status !== 204) {
    try {
      body = await response.json();
    } catch {
      body = null;
    }
  }

  if (!response.ok) {
    if (response.status === 401 && !path.startsWith('/api/auth/login')) {
      clearSession();
      window.dispatchEvent(new Event('eventflow:unauthorized'));
    }
    const detail = (body as { detail?: unknown } | null)?.detail;
    const text = Array.isArray(detail)
      ? detail.map((item) => (item as { msg?: string }).msg ?? 'Invalid value').join(', ')
      : typeof detail === 'string'
        ? detail
        : `Request failed (${response.status})`;
    throw new Error(text);
  }

  return body as T;
}

export type Show = {
  id: number;
  event_id: number;
  venue_id: number;
  venue_name: string;
  venue_address?: string;
  starts_at: string;
  doors_at?: string | null;
  booking_mode: 'reserved' | 'general' | string;
  capacity: number;
  status: string;
  available_seats: number;
  min_price_cents?: number;
  max_price_cents?: number;
};

export type ShowInput = {
  venue_name: string;
  address?: string;
  layout_key: string;
  starts_at: string;
  doors_at?: string | null;
  capacity?: number;
};

export type Seat = {
  id: number;
  show_seat_id: number;
  section_id: number;
  section_name: string;
  section_code: string;
  tier: string;
  row_label: string;
  seat_number: number;
  x: number;
  y: number;
  kind: string;
  view_score: number;
  price_cents: number;
  status: 'available' | 'held' | 'booked' | 'unavailable' | string;
  seat_label: string;
};

export type SeatMap = {
  show: Show;
  sections: { id: number; name: string; code: string; tier: string; color: string; sort_order: number; x: number; y: number }[];
  seats: Seat[];
  stage_label: string;
  layout_key?: string;
  hold_minutes: number;
  max_tickets: number;
};

export type HoldSeat = {
  show_seat_id: number;
  seat_id: number;
  seat_label: string;
  section_name: string;
  tier: string;
  row_label: string;
  seat_number: number;
  price_cents: number;
};

export type Hold = {
  id: number;
  show_id: number;
  status: string;
  expires_at: string;
  total_cents: number;
  seats: HoldSeat[];
  booking_id?: number | null;
};

export type Recommendation = {
  seat_ids: number[];
  labels: string[];
  reason: string;
  total_cents: number;
  tier: string;
  preference?: string;
};

export type BookingItem = {
  seat_label: string;
  price_cents: number;
  ticket_code: string;
};

export type BookingDetail = Booking & {
  reference: string;
  venue_name?: string | null;
  show_starts_at?: string | null;
  payment_reference?: string | null;
  payment_status?: string | null;
  items: BookingItem[];
};

export type TicketInfo = {
  code: string;
  status: string;
  event_name: string;
  event_starts_at: string;
  venue_name: string;
  seat_label?: string | null;
  booking_id: number;
  user_name: string;
};

export type AdminOverview = {
  stats: {
    events: number;
    shows: number;
    bookings: number;
    confirmed_bookings: number;
    seats_sold: number;
    revenue_cents: number;
    active_holds: number;
  };
  recent_bookings: {
    id: number;
    event_name: string | null;
    user_name: string;
    user_email: string;
    tickets: number;
    total_price: number;
    status: string;
    booked_at: string;
  }[];
  payments: {
    reference: string;
    amount_cents: number;
    status: string;
    provider: string;
    created_at: string;
    event_name: string;
    user_email: string;
    booking_id: number;
  }[];
};
