import { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import type { EventItem } from '../api';

type Props = {
  event: EventItem;
  busy: boolean;
  error: string;
  onClose: () => void;
  onConfirm: (seats: number) => void;
};

export default function SeatsModal({ event, busy, error, onClose, onConfirm }: Props) {
  const [seats, setSeats] = useState(10);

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
        className="modal compact"
        role="dialog"
        aria-modal="true"
        aria-labelledby="seats-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <header className="modal-head">
          <div>
            <p className="eyebrow">ADD SEATS</p>
            <h2 id="seats-title">{event.name}</h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </header>
        <p className="muted">Currently {event.seats_available} seats available.</p>
        <label className="form-field">
          Seats to add
          <input
            type="number"
            min={1}
            step="1"
            value={seats}
            onChange={(e) => setSeats(Number(e.target.value))}
            autoFocus
          />
        </label>
        {error && <p className="notice error">{error}</p>}
        <div className="modal-actions">
          <button className="ghost-btn" onClick={onClose} disabled={busy}>Cancel</button>
          <button
            className="primary flex items-center gap-2"
            onClick={() => onConfirm(Math.trunc(seats))}
            disabled={busy || !Number.isFinite(seats) || seats < 1}
          >
            {busy ? 'Adding…' : 'Add seats'} <Plus size={16} />
          </button>
        </div>
      </section>
    </div>
  );
}
