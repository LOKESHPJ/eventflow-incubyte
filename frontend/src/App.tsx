import { useCallback, useEffect, useState } from 'react';
import { LayoutDashboard, Moon, Sun, Ticket, Settings, XCircle } from 'lucide-react';
import {
  clearSession,
  getStoredUser,
  getToken,
  request,
  updateStoredUser,
  type Booking,
  type AdminOverview,
  type EventInput,
  type EventItem,
  type Filters,
  type Show,
  type ShowInput,
  type User,
} from './api';
import Auth from './components/Auth';
import Discover from './components/Discover';
import Bookings from './components/Bookings';
import AdminEvents from './components/AdminEvents';
import BookingModal from './components/BookingModal';
import EventModal from './components/EventModal';
import EventDetailModal from './components/EventDetailModal';
import BookingConfirmationModal from './components/BookingConfirmationModal';
import BookingDetailModal from './components/BookingDetailModal';
import SeatBookingModal from './components/SeatBookingModal';
import ShowModal from './components/ShowModal';
import SeatsModal from './components/SeatsModal';
import { toggleSavedIds } from './lib/eventView';

type Tab = 'discover' | 'bookings' | 'manage';

function toQuery(filters: Filters) {
  const params = new URLSearchParams();
  const textKeys: (keyof Filters)[] = ['q', 'venue', 'category', 'min_price', 'max_price'];
  for (const key of textKeys) {
    const value = filters[key].trim();
    if (value) params.set(key, value);
  }
  if (filters.start) params.set('start', new Date(`${filters.start}T00:00:00`).toISOString());
  if (filters.end) params.set('end', new Date(`${filters.end}T23:59:59.999`).toISOString());
  return params.toString();
}

export default function App() {
  const [user, setUser] = useState<User | null>(getStoredUser());
  const [theme, setTheme] = useState<'dark' | 'light'>(() => (localStorage.getItem('eventflow_theme') === 'light' ? 'light' : 'dark'));
  const [booting, setBooting] = useState(() => !!getToken() && !getStoredUser());
  const [tab, setTab] = useState<Tab>('discover');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [adminOverview, setAdminOverview] = useState<AdminOverview | null>(null);
  const [adminLoading, setAdminLoading] = useState(false);
  const [applied, setApplied] = useState<Filters | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [modalError, setModalError] = useState('');
  const [bookingEvent, setBookingEvent] = useState<EventItem | null>(null);
  const [seatEvent, setSeatEvent] = useState<EventItem | null>(null);
  const [viewBookingId, setViewBookingId] = useState<number | null>(null);
  const [showEvent, setShowEvent] = useState<EventItem | null>(null);
  const [seatsEvent, setSeatsEvent] = useState<EventItem | null>(null);
  const [eventModal, setEventModal] = useState<EventItem | 'new' | null>(null);
  const [detailEvent, setDetailEvent] = useState<EventItem | null>(null);
  const [confirmation, setConfirmation] = useState<{ booking: Booking; event: EventItem } | null>(null);
  const [savedIds, setSavedIds] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem('eventflow_saved');
      return raw ? (JSON.parse(raw) as number[]) : [];
    } catch {
      return [];
    }
  });

  const load = useCallback(async (filters: Filters | null) => {
    setLoading(true);
    setError('');
    try {
      const query = filters ? `?${toQuery(filters)}` : '';
      const [nextEvents, nextBookings] = await Promise.all([
        request<EventItem[]>(filters ? `/api/events/search${query}` : '/api/events'),
        request<Booking[]>('/api/bookings/me'),
      ]);
      setEvents(nextEvents);
      setBookings(nextBookings);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadAdminOverview = useCallback(async () => {
    setAdminLoading(true);
    try {
      setAdminOverview(await request<AdminOverview>('/api/admin/overview'));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setAdminLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!booting) return;
    request<User>('/api/auth/me')
      .then((profile) => {
        updateStoredUser(profile);
        setUser(profile);
      })
      .catch(() => {
        clearSession();
        setUser(null);
      })
      .finally(() => setBooting(false));
  }, [booting]);

  useEffect(() => {
    document.body.classList.toggle('future', theme === 'dark');
    localStorage.setItem('eventflow_theme', theme);
  }, [theme]);

  useEffect(() => {
    if (user?.role === 'admin') void loadAdminOverview();
  }, [user, loadAdminOverview]);

  useEffect(() => {
    const onUnauthorized = () => {
      setUser(null);
      setEvents([]);
      setBookings([]);
      setApplied(null);
      setTab('discover');
      setError('');
      setMessage('');
      setDetailEvent(null);
      setConfirmation(null);
      setBookingEvent(null);
      setSeatEvent(null);
      setViewBookingId(null);
      setShowEvent(null);
      setAdminOverview(null);
    };
    window.addEventListener('eventflow:unauthorized', onUnauthorized);
    return () => window.removeEventListener('eventflow:unauthorized', onUnauthorized);
  }, []);

  useEffect(() => {
    if (user) void load(applied);
  }, [user, load]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    try {
      localStorage.setItem('eventflow_saved', JSON.stringify(savedIds));
    } catch {
      // storage may be unavailable in private mode; saved state still works in memory
    }
  }, [savedIds]);

  function handleAuthenticated(nextUser: User) {
    setApplied(null);
    setTab('discover');
    setMessage('');
    setError('');
    setUser(nextUser);
  }

  function toggleSave(id: number) {
    setSavedIds((ids) => toggleSavedIds(ids, id));
  }

  function logout() {
    clearSession();
    setUser(null);
    setEvents([]);
    setBookings([]);
    setApplied(null);
    setTab('discover');
    setMessage('');
    setError('');
    setDetailEvent(null);
    setConfirmation(null);
    setBookingEvent(null);
    setSeatEvent(null);
    setViewBookingId(null);
    setShowEvent(null);
    setAdminOverview(null);
  }

  function applyFilters(filters: Filters) {
    setApplied(filters);
    void load(filters);
  }

  function resetFilters() {
    setApplied(null);
    void load(null);
  }

  async function openBooking(event: EventItem) {
    setModalError('');
    setError('');
    try {
      const shows = await request<Show[]>(`/api/events/${event.id}/shows`);
      if (shows.length > 0) {
        setBookingEvent(null);
        setDetailEvent(null);
        setSeatEvent(event);
      } else {
        setBookingEvent(event);
      }
    } catch {
      // Fall back to the existing general-admission flow if the seat lookup fails.
      setBookingEvent(event);
    }
  }

  function openTab(next: Tab) {
    setTab(next);
    if (next === 'manage') {
      void load(null);
      void loadAdminOverview();
    } else if (next === 'discover') {
      void load(applied);
    }
  }

  async function confirmBooking(tickets: number) {
    if (!bookingEvent) return;
    const event = bookingEvent;
    setBusy(true);
    setModalError('');
    try {
      const booking = await request<Booking>(`/api/events/${event.id}/book`, {
        method: 'POST',
        body: JSON.stringify({ tickets }),
      });
      setConfirmation({ booking, event });
      setBookingEvent(null);
      setMessage('');
      await load(applied);
    } catch (err) {
      setModalError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function cancelBooking(booking: Booking) {
    if (!window.confirm(`Cancel ${booking.tickets} ticket(s) for "${booking.event_name ?? 'this event'}"?`)) return;
    setBusy(true);
    setError('');
    try {
      await request(`/api/bookings/${booking.id}/cancel`, { method: 'POST' });
      setMessage('Booking cancelled and seats released.');
      await load(applied);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function saveEvent(input: EventInput) {
    const editing = eventModal && eventModal !== 'new' ? eventModal : null;
    setBusy(true);
    setModalError('');
    try {
      if (editing) {
        await request(`/api/events/${editing.id}`, { method: 'PUT', body: JSON.stringify(input) });
      } else {
        await request('/api/events', { method: 'POST', body: JSON.stringify(input) });
      }
      setEventModal(null);
      setMessage(editing ? 'Event updated.' : 'Event created.');
      await load(null);
    } catch (err) {
      setModalError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function deleteEvent(event: EventItem) {
    if (!window.confirm(`Delete "${event.name}"? This cannot be undone.`)) return;
    setBusy(true);
    setError('');
    try {
      await request(`/api/events/${event.id}`, { method: 'DELETE' });
      setMessage('Event deleted.');
      await load(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function addSeats(seats: number) {
    if (!seatsEvent) return;
    setBusy(true);
    setModalError('');
    try {
      await request(`/api/events/${seatsEvent.id}/add-seats`, {
        method: 'POST',
        body: JSON.stringify({ seats }),
      });
      setMessage(`${seats} seat(s) added to ${seatsEvent.name}.`);
      setSeatsEvent(null);
      await load(null);
    } catch (err) {
      setModalError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function publishShow(input: ShowInput) {
    if (!showEvent) return;
    setBusy(true);
    setModalError('');
    try {
      await request(`/api/events/${showEvent.id}/shows`, {
        method: 'POST',
        body: JSON.stringify(input),
      });
      setMessage(`Reserved seating published for ${showEvent.name}.`);
      setShowEvent(null);
      await load(null);
    } catch (err) {
      setModalError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (booting) {
    return (
      <div className="splash">
        <span className="brand-icon"><Ticket /></span>
        <p>Loading EventFlow…</p>
      </div>
    );
  }

  if (!user) {
    return <Auth theme={theme} onToggleTheme={() => setTheme((value) => value === 'dark' ? 'light' : 'dark')} onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="topbar">
        <div className="brand">
          <span className="brand-icon"><Ticket /></span>
          <span className="brand-word">eventflow</span>
          <span className="brand-tag">LIVE / 2026</span>
        </div>
        <nav aria-label="Primary">
          <button className={tab === 'discover' ? 'active' : ''} onClick={() => openTab('discover')}>
            <LayoutDashboard size={16} /> Discover
          </button>
          <button className={tab === 'bookings' ? 'active' : ''} onClick={() => openTab('bookings')}>
            <Ticket size={16} /> My bookings <span className="count">{bookings.length}</span>
          </button>
          {user.role === 'admin' && (
            <button className={tab === 'manage' ? 'active' : ''} onClick={() => openTab('manage')}>
              <Settings size={16} /> Manage
            </button>
          )}
        </nav>
        <div className="topbar-end">
          {!user.email.endsWith('@eventflow.dev') && (
            <span className="user-chip">
              <span className="user-dot">{user.name.slice(0, 1).toUpperCase()}</span>
              <span>{user.name.split(' ')[0]}</span>
              {user.role === 'admin' && <em>Admin</em>}
            </span>
          )}
          <button
            className="theme-toggle"
            onClick={() => setTheme((value) => value === 'dark' ? 'light' : 'dark')}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <button className="logout" onClick={logout}>Sign out</button>
        </div>
      </header>

      <main className="content" id="main-content">
        {message && (
          <div className="notice" role="status" aria-live="polite">
            <span>{message}</span>
            <button onClick={() => setMessage('')} aria-label="Dismiss"><XCircle size={16} /></button>
          </div>
        )}
        {error && (
          <div className="notice error" role="alert">
            <span>{error}</span>
            <button onClick={() => setError('')} aria-label="Dismiss"><XCircle size={16} /></button>
          </div>
        )}

        <div className="tab-panel" key={tab}>
        {tab === 'discover' && (
          <Discover
            events={events}
            loading={loading}
            initialFilters={applied}
            savedIds={savedIds}
            onBook={(event) => { void openBooking(event); }}
            onApply={applyFilters}
            onReset={resetFilters}
            onToggleSave={toggleSave}
            onDetails={(event) => setDetailEvent(event)}
          />
        )}

        {tab === 'bookings' && (
          <Bookings
            bookings={bookings}
            loading={loading}
            busy={busy}
            onCancel={cancelBooking}
            onView={(booking) => setViewBookingId(booking.id)}
            onExplore={() => openTab('discover')}
          />
        )}

        {tab === 'manage' && user.role === 'admin' && (
          <AdminEvents
            events={events}
            loading={loading}
            overview={adminOverview}
            overviewLoading={adminLoading}
            onCreate={() => {
              setModalError('');
              setEventModal('new');
            }}
            onEdit={(event) => {
              setModalError('');
              setEventModal(event);
            }}
            onAddSeats={(event) => {
              setModalError('');
              setSeatsEvent(event);
            }}
            onReserve={(event) => {
              setModalError('');
              setShowEvent(event);
            }}
            onDelete={deleteEvent}
          />
        )}
        </div>

        <footer>
          <span className="footer-brand"><span className="brand-icon mini"><Ticket /></span> eventflow</span>
          <span>Independent ticketing for curious people.</span>
          <span>© 2026 · Built with care · Reserved seating live</span>
        </footer>
      </main>

      {bookingEvent && (
        <BookingModal
          key={bookingEvent.id}
          event={bookingEvent}
          busy={busy}
          error={modalError}
          onClose={() => { setBookingEvent(null); setModalError(''); }}
          onConfirm={confirmBooking}
        />
      )}

      {eventModal && (
        <EventModal
          key={eventModal === 'new' ? 'new' : eventModal.id}
          initial={eventModal === 'new' ? null : eventModal}
          busy={busy}
          error={modalError}
          onClose={() => { setEventModal(null); setModalError(''); }}
          onSubmit={saveEvent}
        />
      )}

      {showEvent && (
        <ShowModal
          key={showEvent.id}
          event={showEvent}
          busy={busy}
          error={modalError}
          onClose={() => { setShowEvent(null); setModalError(''); }}
          onSubmit={publishShow}
        />
      )}

      {seatsEvent && (
        <SeatsModal
          key={seatsEvent.id}
          event={seatsEvent}
          busy={busy}
          error={modalError}
          onClose={() => { setSeatsEvent(null); setModalError(''); }}
          onConfirm={addSeats}
        />
      )}

      {detailEvent && (
        <EventDetailModal
          event={detailEvent}
          saved={savedIds.includes(detailEvent.id)}
          onToggleSave={toggleSave}
          onClose={() => setDetailEvent(null)}
          onBook={() => {
            setModalError('');
            setDetailEvent(null);
            void openBooking(detailEvent);
          }}
        />
      )}

      {seatEvent && (
        <SeatBookingModal
          key={seatEvent.id}
          event={seatEvent}
          saved={savedIds.includes(seatEvent.id)}
          onToggleSave={toggleSave}
          onClose={() => { setSeatEvent(null); setModalError(''); }}
          onBooked={() => { void load(applied); }}
          onViewBookings={() => {
            setSeatEvent(null);
            openTab('bookings');
          }}
        />
      )}

      {viewBookingId !== null && (
        <BookingDetailModal
          key={viewBookingId}
          bookingId={viewBookingId}
          busy={busy}
          onClose={() => setViewBookingId(null)}
          onCancel={(booking) => {
            setViewBookingId(null);
            void cancelBooking(booking);
          }}
        />
      )}

      {confirmation && (
        <BookingConfirmationModal
          event={confirmation.event}
          booking={confirmation.booking}
          onClose={() => setConfirmation(null)}
          onViewBookings={() => {
            setConfirmation(null);
            openTab('bookings');
          }}
        />
      )}
    </div>
  );
}
