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
  const [layoutKey, setLayoutKey] = useState('theatre');
  const [capacity, setCapacity] = useState(400);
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
      capacity: layoutKey === 'standing' ? capacity : undefined,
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
              <option value="theatre">Theatre · curved auditorium</option>
              <option value="conference">Conference · straight rows</option>
              <option value="workshop">Workshop · tables</option>
              <option value="stadium">Stadium · circular bowl</option>
              <option value="comedy">Comedy · half circle</option>
              <option value="standing">Standing room · no seats</option>
            </select>
          </label>
          <label className="form-field">
            Show starts
            <input type="datetime-local" value={startsAt} onChange={(changeEvent) => setStartsAt(changeEvent.target.value)} />
          </label>
          {layoutKey === 'standing' && (
            <label className="form-field">
              Standing capacity
              <input
                type="number"
                min={1}
                max={100000}
                value={capacity}
                onChange={(changeEvent) => setCapacity(Math.max(1, Number(changeEvent.target.value) || 1))}
              />
            </label>
          )}
        </div>

        <p className="show-modal-note">
          Seated layouts create VIP, Premium, Regular and Accessible inventory. Standing room creates
          general-admission capacity instead. Reserved seating cannot be added after a booking exists.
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
