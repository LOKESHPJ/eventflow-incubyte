import { useEffect, useState } from 'react';
import { Minus, Plus, RefreshCcw, ShieldCheck, Ticket, X } from 'lucide-react';
import type { EventItem } from '../api';
import { formatDateTime, money } from '../lib/format';

type Props = {
  event: EventItem;
  busy: boolean;
  error: string;
  onClose: () => void;
  onConfirm: (tickets: number) => void;
};

export default function BookingModal({ event, busy, error, onClose, onConfirm }: Props) {
  const [tickets, setTickets] = useState(1);
  const max = event.seats_available;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  function setQuantity(value: number) {
    if (!Number.isFinite(value)) return;
    setTickets(Math.min(max, Math.max(1, Math.trunc(value))));
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <header className="modal-head">
          <div>
            <p className="eyebrow">RESERVE YOUR SPOT</p>
            <h2 id="booking-title">{event.name}</h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </header>

        <div className="modal-meta">
          <span><Ticket size={15} /> {formatDateTime(event.starts_at)}</span>
          <span>{event.venue}</span>
          <span>{max} seats available</span>
        </div>

        <div className="qty-row">
          <span>Number of tickets</span>
          <div className="qty">
            <button type="button" onClick={() => setQuantity(tickets - 1)} disabled={tickets <= 1} aria-label="Fewer tickets">
              <Minus size={15} />
            </button>
            <input
              type="number"
              min={1}
              max={max}
              value={tickets}
              onChange={(e) => setQuantity(Number(e.target.value))}
              aria-label="Ticket quantity"
              autoFocus
            />
            <button type="button" onClick={() => setQuantity(tickets + 1)} disabled={tickets >= max} aria-label="More tickets">
              <Plus size={15} />
            </button>
          </div>
        </div>

        <div className="total-row">
          <span>{tickets} × {money(event.ticket_price)}</span>
          <b>{money(tickets * event.ticket_price)}</b>
        </div>

        <ul className="trust-row">
          <li><ShieldCheck size={13} /> Instant confirmation</li>
          <li><RefreshCcw size={13} /> Free cancellation before start</li>
        </ul>

        {error && <p className="notice error">{error}</p>}

        <div className="modal-actions">
          <button className="ghost-btn" onClick={onClose} disabled={busy}>Keep browsing</button>
          <button className="primary flex items-center gap-2" onClick={() => onConfirm(tickets)} disabled={busy}>
            {busy ? 'Booking…' : 'Confirm booking'} <Ticket size={16} />
          </button>
        </div>
      </section>
    </div>
  );
}
