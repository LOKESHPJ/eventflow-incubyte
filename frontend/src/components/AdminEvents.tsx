import { CalendarDays, MapPin, Pencil, Plus, Trash2, Ticket } from 'lucide-react';
import type { EventItem } from '../api';
import { dateParts, formatDateTime, money } from '../lib/format';

type Props = {
  events: EventItem[];
  loading: boolean;
  onCreate: () => void;
  onEdit: (event: EventItem) => void;
  onAddSeats: (event: EventItem) => void;
  onDelete: (event: EventItem) => void;
};

export default function AdminEvents({ events, loading, onCreate, onEdit, onAddSeats, onDelete }: Props) {
  const seats = events.reduce((total, event) => total + event.seats_available, 0);
  const average = events.length ? events.reduce((total, event) => total + event.ticket_price, 0) / events.length : 0;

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

      {loading && <p className="muted">Loading events…</p>}

      <div className="admin-list">
        {events.map((event, index) => {
          const date = dateParts(event.starts_at);
          return (
            <article className="admin-row" key={event.id}>
              <span className="admin-index">{String(index + 1).padStart(2, '0')}</span>
              <div className="admin-main">
                <div className="admin-title">
                  <b>{event.name}</b>
                  <span className="code">{event.event_code}</span>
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
