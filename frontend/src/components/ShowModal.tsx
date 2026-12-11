import { useEffect, useState } from 'react';
import { Armchair, CalendarDays, MapPin, X } from 'lucide-react';
import type { EventItem, ShowInput } from '../api';
import { toDatetimeLocal } from '../lib/format';

type Props = {
  event: EventItem;
  busy: boolean;
  error: string;
  onClose: () => void;
  onSubmit: (input: ShowInput) => void;
};

export default function ShowModal({ event, busy, error, onClose, onSubmit }: Props) {
  const [venueName, setVenueName] = useState(event.venue);
  const [address, setAddress] = useState('');
  const [layoutKey, setLayoutKey] = useState('grand-hall');
  const [startsAt, setStartsAt] = useState(toDatetimeLocal(event.starts_at));

  useEffect(() => {
    const onKeyDown = (keyEvent: KeyboardEvent) => {
      if (keyEvent.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  function submit() {
    const start = new Date(startsAt);
    if (Number.isNaN(start.getTime())) return;
    onSubmit({
      venue_name: venueName.trim(),
      address: address.trim(),
      layout_key: layoutKey,
      starts_at: start.toISOString(),
      doors_at: new Date(start.getTime() - 60 * 60 * 1000).toISOString(),
    });
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        className="modal show-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="show-modal-title"
        onMouseDown={(mouseEvent) => mouseEvent.stopPropagation()}
      >
        <header className="modal-head">
          <div>
            <p className="eyebrow">RESERVED SEATING</p>
            <h2 id="show-modal-title">Publish a show</h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close show setup"><X size={18} /></button>
        </header>

        <div className="show-modal-event">
          <span className="show-modal-icon"><Armchair size={20} /></span>
          <div>
            <b>{event.name}</b>
            <span><CalendarDays size={13} /> {event.event_code}</span>
            <span><MapPin size={13} /> {event.venue}</span>
          </div>
        </div>

        <div className="form-grid show-form">
          <label className="form-field span-2">
            Venue name
            <input value={venueName} onChange={(changeEvent) => setVenueName(changeEvent.target.value)} maxLength={160} />
          </label>
          <label className="form-field span-2">
            Address
            <input value={address} onChange={(changeEvent) => setAddress(changeEvent.target.value)} placeholder="Street, city" maxLength={255} />
          </label>
          <label className="form-field">
            Layout
            <select value={layoutKey} onChange={(changeEvent) => setLayoutKey(changeEvent.target.value)}>
              <option value="grand-hall">Grand Hall · 144 seats</option>
              <option value="studio">Studio · 144 seats</option>
            </select>
          </label>
          <label className="form-field">
            Show starts
            <input type="datetime-local" value={startsAt} onChange={(changeEvent) => setStartsAt(changeEvent.target.value)} />
          </label>
        </div>

        <p className="show-modal-note">
          This creates an interactive map with VIP, Premium, Regular and Accessible seats. Reserved seating cannot be added after a general-admission booking exists.
        </p>

        {error && <p className="notice error">{error}</p>}

        <div className="modal-actions">
          <button className="ghost-btn" onClick={onClose} disabled={busy}>Cancel</button>
          <button className="primary" onClick={submit} disabled={busy || venueName.trim().length < 2}>
            {busy ? 'Publishing…' : 'Publish reserved seating'}
          </button>
        </div>
      </section>
    </div>
  );
}
