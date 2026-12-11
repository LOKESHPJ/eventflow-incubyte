import { useEffect, useState } from 'react';
import { CalendarDays, CalendarPlus, MapPin, ShieldCheck, Ticket, X } from 'lucide-react';
import type { BookingDetail } from '../api';
import { request } from '../api';
import { formatDateTime, isCancelable, money } from '../lib/format';
import { buildIcs, downloadIcs, plusHours } from '../lib/calendar';

type Props = {
  bookingId: number;
  busy: boolean;
  onClose: () => void;
  onCancel: (booking: BookingDetail) => void;
};

const STATUS_LABEL: Record<string, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  cancelled: 'Cancelled',
  expired: 'Expired',
};

export default function BookingDetailModal({ bookingId, busy, onClose, onCancel }: Props) {
  const [booking, setBooking] = useState<BookingDetail | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    request<BookingDetail>(`/api/bookings/${bookingId}`)
      .then((detail) => { if (!cancelled) setBooking(detail); })
      .catch((err) => { if (!cancelled) setError((err as Error).message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [bookingId]);

  useEffect(() => {
    const onKeyDown = (keyEvent: KeyboardEvent) => {
      if (keyEvent.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  function addToCalendar() {
    if (!booking) return;
    const start = booking.show_starts_at ?? booking.event_starts_at ?? booking.booked_at;
    downloadIcs(
      `eventflow-${booking.reference}.ics`,
      buildIcs({
        title: booking.event_name ?? 'EventFlow booking',
        start,
        end: plusHours(start, 2),
        location: booking.venue_name ?? '',
        description: `${booking.reference} · ${booking.items.map((item) => item.seat_label).join(', ')} · EventFlow`,
        uid: `booking-${booking.id}@eventflow`,
      }),
    );
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        className="modal booking-detail-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-detail-title"
        onMouseDown={(mouseEvent) => mouseEvent.stopPropagation()}
      >
        <header className="modal-head">
          <div>
            <p className="eyebrow">YOUR TICKETS</p>
            <h2 id="booking-detail-title">{booking?.event_name ?? 'Booking details'}</h2>
            {booking && <span className={`status-pill ${booking.status}`}>{STATUS_LABEL[booking.status] ?? booking.status}</span>}
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close booking details"><X size={18} /></button>
        </header>

        {loading && <p className="muted">Loading your tickets…</p>}
        {error && <p className="notice error">{error}</p>}

        {booking && (
          <>
            <div className="detail-meta">
              <span><CalendarDays size={14} /> {formatDateTime(booking.show_starts_at ?? booking.event_starts_at ?? booking.booked_at)}</span>
              <span><MapPin size={14} /> {booking.venue_name ?? 'Venue confirmed at the door'}</span>
              <span><Ticket size={14} /> {booking.reference}</span>
            </div>

            <div className="ticket-stack">
              {booking.items.length === 0 && (
                <p className="muted">This is a general-admission booking. Show reference {booking.reference} at the door.</p>
              )}
              {booking.items.map((item) => (
                <div className={`mini-ticket${booking.status === 'cancelled' ? ' void' : ''}`} key={item.ticket_code}>
                  <div>
                    <b>{item.seat_label}</b>
                    <span>{money(item.price_cents / 100)} · Admit one</span>
                  </div>
                  <div className="ticket-code">
                    <code>{item.ticket_code}</code>
                    <div className="barcode" aria-hidden="true" />
                  </div>
                </div>
              ))}
            </div>

            <div className="confirm-facts">
              <div><span>Reference</span><b>{booking.reference}</b></div>
              <div><span>Tickets</span><b>{booking.tickets}</b></div>
              <div><span>Total</span><b>{money(booking.total_price)}</b></div>
            </div>

            <p className="confirm-note">
              <ShieldCheck size={15} /> Booked {formatDateTime(booking.booked_at)}. Each ticket is unique to one seat.
            </p>

            <div className="modal-actions confirm-actions">
              {isCancelable(booking) && (
                <button className="ghost-btn danger" onClick={() => onCancel(booking)} disabled={busy}>Cancel booking</button>
              )}
              <button className="ghost-btn" onClick={addToCalendar}><CalendarPlus size={15} /> Add to calendar</button>
              <button className="primary" onClick={onClose}>Close</button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
