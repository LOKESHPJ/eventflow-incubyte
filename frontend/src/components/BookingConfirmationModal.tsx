import { useEffect } from 'react';
import { ArrowRight, CalendarDays, CalendarPlus, CheckCircle2, MapPin, ShieldCheck, X } from 'lucide-react';
import type { Booking, EventItem } from '../api';
import { formatDateTime, money } from '../lib/format';
import { eventImage } from '../lib/eventMedia';
import { buildIcs, downloadIcs, plusHours } from '../lib/calendar';

type Props = {
  event: EventItem;
  booking: Booking;
  onClose: () => void;
  onViewBookings: () => void;
};

export default function BookingConfirmationModal({ event, booking, onClose, onViewBookings }: Props) {
  const reference = `EF-${String(booking.id).padStart(4, '0')}`;
  const photo = eventImage(event.category);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  function addToCalendar() {
    downloadIcs(
      `eventflow-${reference}.ics`,
      buildIcs({
        title: event.name,
        start: event.starts_at,
        end: plusHours(event.starts_at, 2),
        location: `${event.venue}, ${event.category}`,
        description: `${reference} · ${booking.tickets} ticket(s) · ${money(booking.total_price)} · EventFlow`,
        uid: `booking-${booking.id}@eventflow`,
      }),
    );
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        className="modal confirmation"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <header className="confirm-head">
          <span className="confirm-check"><CheckCircle2 size={26} /></span>
          <div>
            <p className="eyebrow">BOOKING CONFIRMED</p>
            <h2 id="confirm-title">You’re in.</h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </header>

        <div className="confirm-event">
          {photo ? <img src={photo} alt="" /> : <div className="confirm-thumb"></div>}
          <div>
            <b>{event.name}</b>
            <span><CalendarDays size={14} /> {formatDateTime(event.starts_at)}</span>
            <span><MapPin size={14} /> {event.venue}</span>
          </div>
        </div>

        <div className="confirm-facts">
          <div><span>Reference</span><b>{reference}</b></div>
          <div><span>Tickets</span><b>{booking.tickets}</b></div>
          <div><span>Total</span><b>{money(booking.total_price)}</b></div>
        </div>

        <p className="confirm-note">
          <ShieldCheck size={15} /> Saved to My bookings. Show this reference at the door.
        </p>

        <div className="modal-actions">
          <button className="ghost-btn" onClick={addToCalendar}><CalendarPlus size={15} /> Add to calendar</button>
          <button className="primary" onClick={onViewBookings}>View my bookings <ArrowRight size={15} /></button>
        </div>
      </section>
    </div>
  );
}
