const API = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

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
