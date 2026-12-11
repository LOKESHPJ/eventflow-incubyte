import { CalendarDays, Heart, ShoppingBag } from 'lucide-react';
import type { Booking } from '../api';
import { dateParts, formatDateTime, isCancelable, money } from '../lib/format';

type Props = {
  bookings: Booking[];
  loading: boolean;
  busy: boolean;
  onCancel: (booking: Booking) => void;
  onView: (booking: Booking) => void;
  onExplore: () => void;
};

export default function Bookings({ bookings, loading, busy, onCancel, onView, onExplore }: Props) {
  return (
    <section className="page">
      <div className="section-heading">
        <div>
          <p className="eyebrow">YOUR PLANS, ALL IN ONE PLACE</p>
          <h2>My bookings <span>({bookings.length})</span></h2>
        </div>
        <span className="section-note">Keep the ones worth leaving home for.</span>
      </div>

      {loading && <p className="muted">Loading bookings…</p>}

      <div className="booking-list">
        {bookings.map((booking) => {
          const date = dateParts(booking.event_starts_at ?? booking.booked_at);
          return (
            <article className={`ticket-card ${booking.status}`} key={booking.id}>
              <div className="ticket-stub">
                <span>{date.month}</span>
                <b>{date.day}</b>
                <small>{date.year}</small>
              </div>
              <div className="booking-main">
                <div className="booking-top">
                  <b>{booking.event_name ?? `Event #${booking.event_id}`}</b>
                  <span className={`status ${booking.status}`}>{booking.status}</span>
                </div>
                <span className="booking-meta">
                  <CalendarDays size={13} />
                  {booking.event_starts_at ? formatDateTime(booking.event_starts_at) : 'Date unavailable'}
                </span>
                <div className="booking-facts">
                  <span>{booking.tickets} ticket{booking.tickets === 1 ? '' : 's'}</span>
                  <span>{money(booking.total_price)}</span>
                  <span>Booking #{booking.id}</span>
                </div>
                <small>Booked {formatDateTime(booking.booked_at)}</small>
              </div>
              <div className="ticket-actions">
                <div className="barcode" aria-hidden="true"></div>
                {booking.status === 'confirmed' && (
                  <button className="view-ticket-btn" onClick={() => onView(booking)} disabled={busy}>View tickets</button>
                )}
                {isCancelable(booking) ? (
                  <button className="cancel-btn" onClick={() => onCancel(booking)} disabled={busy}>Cancel booking</button>
                ) : booking.status === 'confirmed' ? (
                  <small className="muted">Event started</small>
                ) : (
                  <span className="void-stamp">Void</span>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {!loading && bookings.length === 0 && (
        <div className="empty">
          <span className="empty-icon"><Heart size={26} /></span>
          <h3>Your next memory is waiting</h3>
          <p>Explore the lineup and book your first experience.</p>
          <button className="primary flex items-center gap-2" onClick={onExplore}>
            <ShoppingBag size={16} /> Explore events
          </button>
        </div>
      )}
    </section>
  );
}
