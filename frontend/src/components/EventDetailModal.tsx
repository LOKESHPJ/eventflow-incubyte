import { useEffect } from 'react';
import { ArrowRight, CalendarDays, CalendarPlus, Heart, MapPin, Ticket, X } from 'lucide-react';
import type { EventItem } from '../api';
import { dateParts, formatDateTime, hasStarted } from '../lib/format';
import { availabilityLabel, eventBlurb } from '../lib/eventView';
import { eventImage } from '../lib/eventMedia';
import { buildIcs, downloadIcs, plusHours } from '../lib/calendar';

type Props = {
  event: EventItem;
  saved: boolean;
  onClose: () => void;
  onBook: () => void;
  onToggleSave: (id: number) => void;
};

export default function EventDetailModal({ event, saved, onClose, onBook, onToggleSave }: Props) {
  const date = dateParts(event.starts_at);
  const soldOut = event.seats_available === 0;
  const started = hasStarted(event.starts_at);
  const disabled = soldOut || started;
  const tone = event.id % 4;
  const photo = eventImage(event.category);

  function addToCalendar() {
    downloadIcs(
      `eventflow-${event.id}.ics`,
      buildIcs({
        title: event.name,
        start: event.starts_at,
        end: plusHours(event.starts_at, 2),
        location: `${event.venue}, ${event.category}`,
        description: `${event.name} · ${formatDateTime(event.starts_at)} · EventFlow`,
        uid: `event-${event.id}@eventflow`,
      }),
    );
  }

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        className="modal event-detail"
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className={`detail-art event-art art-${tone}${photo ? ' has-photo' : ''}`}>
          {photo ? (
            <img className="event-photo" src={photo} alt="" />
          ) : (
            <>
              <div className="art-ring"></div>
              <div className="art-shape"></div>
              <span className="art-symbol">{['✳', '♫', '◈', '✺'][tone]}</span>
            </>
          )}
          <div className="art-top">
            <span className="category">{event.category}</span>
            <span className="art-number">{event.event_code}</span>
          </div>
          <span className="art-word">{event.name.split(' ')[0]}</span>
          <div className="art-date"><b>{date.day}</b><span>{date.month}</span></div>
          <span className="detail-stamp">ADMIT ONE</span>
        </div>

        <div className="detail-body">
          <div className="detail-head">
            <div>
              <p className="eyebrow">EVENT DETAILS</p>
              <h2 id="detail-title">{event.name}</h2>
            </div>
            <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
          </div>

          <div className="detail-meta">
            <span><CalendarDays size={14} /> {formatDateTime(event.starts_at)}</span>
            <span><MapPin size={14} /> {event.venue}</span>
          </div>

          <p className="detail-copy">{eventBlurb(event)}</p>

          <div className="detail-facts">
            <div><span>Seating</span><b>{event.reserved_seating ? 'Reserved' : 'General admission'}</b></div>
            <div><span>Availability</span><b>{availabilityLabel(event.seats_available)}</b></div>
            <div><span>Category</span><b>{event.category}</b></div>
          </div>

          <ul className="detail-points">
            <li><Ticket size={14} /> {event.reserved_seating ? 'Pick exact seats from an interactive venue map with live availability.' : 'Seats are released in real time as bookings are confirmed.'}</li>
            <li><CalendarDays size={14} /> Cancel from My bookings any time before the event starts.</li>
            <li><Heart size={14} /> Your total is shown before confirming and the price is locked.</li>
          </ul>

          <div className="modal-actions detail-actions">
            <button className="ghost-btn" onClick={onClose}>Close</button>
            <button className="ghost-btn" onClick={addToCalendar}><CalendarPlus size={15} /> Calendar</button>
            <button
              className={`save-detail${saved ? ' saved' : ''}`}
              onClick={() => onToggleSave(event.id)}
              aria-pressed={saved}
            >
              <Heart size={15} fill={saved ? 'currentColor' : 'none'} /> {saved ? 'Saved' : 'Save event'}
            </button>
            <button className="primary" onClick={onBook} disabled={disabled}>
              {soldOut ? 'Sold out' : started ? 'Started' : event.reserved_seating ? 'Choose seats' : 'Get tickets'} {!disabled && <ArrowRight size={15} />}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
