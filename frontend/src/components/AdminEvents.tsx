import { Armchair, CalendarDays, MapPin, Pencil, Plus, Trash2, Ticket } from 'lucide-react';
import type { AdminOverview, EventItem } from '../api';
import { dateParts, formatDateTime, money } from '../lib/format';
import { eventImage } from '../lib/eventMedia';

type Props = {
  events: EventItem[];
  loading: boolean;
  overview: AdminOverview | null;
  overviewLoading: boolean;
  onCreate: () => void;
  onEdit: (event: EventItem) => void;
  onAddSeats: (event: EventItem) => void;
  onReserve: (event: EventItem) => void;
  onDelete: (event: EventItem) => void;
};

export default function AdminEvents({ events, loading, overview, overviewLoading, onCreate, onEdit, onAddSeats, onReserve, onDelete }: Props) {
  const seats = events.reduce((total, event) => total + event.seats_available, 0);
  const average = events.length ? events.reduce((total, event) => total + event.ticket_price, 0) / events.length : 0;
  const categoryStats = Object.entries(events.reduce<Record<string, number>>((counts, event) => {
    counts[event.category] = (counts[event.category] ?? 0) + 1;
    return counts;
  }, {})).sort((a, b) => b[1] - a[1]);
  const maxCategory = Math.max(1, ...categoryStats.map(([, count]) => count));

  return (
    <section className="page">
      <div className="section-heading">
        <div>
          <p className="eyebrow">ADMIN WORKSPACE</p>
          <h2>Manage events <span>({events.length})</span></h2>
        </div>
        <button className="primary flex items-center gap-2" onClick={onCreate}>
          <Plus size={16} /> New event
        </button>
      </div>

      {overviewLoading && <p className="muted">Loading control room…</p>}

      {overview && (
        <section className="control-room">
          <div className="control-stats">
            <article><span>Revenue</span><b>{money(overview.stats.revenue_cents / 100)}</b><small>paid</small></article>
            <article><span>Bookings</span><b>{overview.stats.confirmed_bookings}</b><small>{overview.stats.bookings} total</small></article>
            <article><span>Seats sold</span><b>{overview.stats.seats_sold}</b><small>across shows</small></article>
            <article><span>Active holds</span><b>{overview.stats.active_holds}</b><small>right now</small></article>
          </div>
          <div className="control-grid">
            <div className="control-panel">
              <div className="control-head"><span>Recent bookings</span><small>{overview.recent_bookings.length} latest</small></div>
              <div className="control-table-wrap">
                <table className="control-table">
                  <thead><tr><th>User</th><th>Event</th><th>Tickets</th><th>Total</th><th>Status</th></tr></thead>
                  <tbody>
                    {overview.recent_bookings.map((booking) => (
                      <tr key={booking.id}>
                        <td>{booking.user_name}<small>{booking.user_email}</small></td>
                        <td>{booking.event_name ?? 'Event'}<small>{formatDateTime(booking.booked_at)}</small></td>
                        <td>{booking.tickets}</td>
                        <td>{money(booking.total_price)}</td>
                        <td><span className={`status-pill ${booking.status}`}>{booking.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="control-panel">
              <div className="control-head"><span>Payments</span><small>{overview.payments.length} latest</small></div>
              <div className="control-table-wrap">
                <table className="control-table">
                  <thead><tr><th>Reference</th><th>Event</th><th>Amount</th><th>Status</th></tr></thead>
                  <tbody>
                    {overview.payments.map((payment) => (
                      <tr key={payment.reference}>
                        <td><code>{payment.reference}</code><small>{payment.user_email}</small></td>
                        <td>{payment.event_name}<small>{payment.provider}</small></td>
                        <td>{money(payment.amount_cents / 100)}</td>
                        <td><span className={`status-pill ${payment.status}`}>{payment.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>
      )}

      <div className="admin-stats">
        <article className="stat-card">
          <span>Upcoming</span>
          <b>{events.length}</b>
          <small>live events</small>
        </article>
        <article className="stat-card">
          <span>Seats on sale</span>
          <b>{seats}</b>
          <small>across the calendar</small>
        </article>
        <article className="stat-card accent">
          <span>Average ticket</span>
          <b>{money(average)}</b>
          <small>per seat</small>
        </article>
      </div>

      {categoryStats.length > 0 && (
        <section className="category-mix">
          <div className="mix-head">
            <span>Category mix</span>
            <span>{events.length} events</span>
          </div>
          {categoryStats.map(([category, count]) => (
            <div className="mix-row" key={category}>
              <span>{category}</span>
              <div className="mix-bar"><i style={{ width: `${Math.round((count / maxCategory) * 100)}%` }}></i></div>
              <b>{count}</b>
            </div>
          ))}
        </section>
      )}

      {loading && <p className="muted">Loading events…</p>}

      <div className="admin-list">
        {events.map((event, index) => {
          const date = dateParts(event.starts_at);
          const photo = eventImage(event.category);
          return (
            <article className="admin-row" key={event.id}>
              <span className="admin-index">{String(index + 1).padStart(2, '0')}</span>
              <div className="admin-main">
                <div className="admin-title">
                  {photo && <img className="admin-thumb" src={photo} alt="" loading="eager" />}
                  <b>{event.name}</b>
                  <span className="code">{event.event_code}</span>
                  {event.reserved_seating && <span className="reserved-badge">Reserved seating</span>}
                </div>
                <span><CalendarDays size={13} /> {formatDateTime(event.starts_at)}</span>
                <span><MapPin size={13} /> {event.venue} · {event.category}</span>
              </div>
              <div className="admin-date">
                <b>{date.day}</b>
                <small>{date.month}</small>
              </div>
              <div className="admin-stat">
                <b>{money(event.ticket_price)}</b>
                <small>{event.seats_available} seats</small>
              </div>
              <div className="admin-actions">
                <button onClick={() => onEdit(event)}><Pencil size={14} /> Edit</button>
                <button onClick={() => onAddSeats(event)}><Ticket size={14} /> Seats</button>
                <button onClick={() => onReserve(event)} disabled={event.reserved_seating} title={event.reserved_seating ? 'Reserved seating is already published' : 'Publish reserved seating'}>
                  <Armchair size={14} /> {event.reserved_seating ? 'Reserved' : 'Reserve'}
                </button>
                <button className="danger" onClick={() => onDelete(event)}><Trash2 size={14} /> Delete</button>
              </div>
            </article>
          );
        })}
      </div>

      {!loading && events.length === 0 && (
        <div className="empty">
          <span className="empty-icon"><Ticket size={26} /></span>
          <h3>No upcoming events</h3>
          <p>Create your first event to start selling tickets.</p>
          <button className="primary" onClick={onCreate}>Create an event</button>
        </div>
      )}
    </section>
  );
}
