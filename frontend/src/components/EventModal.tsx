import { useEffect, useState } from 'react';
import { CalendarPlus, Save, X } from 'lucide-react';
import type { EventInput, EventItem } from '../api';
import { defaultStart, toDatetimeLocal } from '../lib/format';

type Props = {
  initial: EventItem | null;
  busy: boolean;
  error: string;
  onClose: () => void;
  onSubmit: (input: EventInput) => void;
};

export default function EventModal({ initial, busy, error, onClose, onSubmit }: Props) {
  const [form, setForm] = useState({
    event_code: initial?.event_code ?? '',
    name: initial?.name ?? '',
    venue: initial?.venue ?? '',
    category: initial?.category ?? '',
    starts_at: initial ? toDatetimeLocal(initial.starts_at) : defaultStart(),
    ticket_price: initial ? String(initial.ticket_price) : '',
    seats_available: initial ? String(initial.seats_available) : '',
  });

  const update = (key: keyof typeof form, value: string) => setForm((current) => ({ ...current, [key]: value }));

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    onSubmit({
      event_code: form.event_code.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category.trim(),
      starts_at: new Date(form.starts_at).toISOString(),
      ticket_price: Number(form.ticket_price),
      seats_available: Number(form.seats_available),
    });
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-modal-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <header className="modal-head">
          <div>
            <p className="eyebrow">{initial ? 'EDIT EVENT' : 'NEW EVENT'}</p>
            <h2 id="event-modal-title">{initial ? initial.name : 'Create an event'}</h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </header>

        <form onSubmit={submit} className="form-grid event-form">
          <label className="form-field span-3">
            Event name
            <input required minLength={2} maxLength={160} value={form.name} onChange={(e) => update('name', e.target.value)} placeholder="Neon Nights Live" autoFocus />
          </label>
          <label className="form-field">
            Event code
            <input required minLength={2} maxLength={40} value={form.event_code} onChange={(e) => update('event_code', e.target.value)} placeholder="NEON-2026" />
          </label>
          <label className="form-field">
            Category
            <input required minLength={2} maxLength={60} value={form.category} onChange={(e) => update('category', e.target.value)} placeholder="Music" />
          </label>
          <label className="form-field">
            Venue
            <input required minLength={2} maxLength={160} value={form.venue} onChange={(e) => update('venue', e.target.value)} placeholder="Skyline Arena" />
          </label>
          <label className="form-field">
            Date and time
            <input required type="datetime-local" value={form.starts_at} onChange={(e) => update('starts_at', e.target.value)} />
          </label>
          <label className="form-field">
            Ticket price (₹)
            <input required type="number" min="0" step="1" value={form.ticket_price} onChange={(e) => update('ticket_price', e.target.value)} placeholder="1499" />
          </label>
          <label className="form-field">
            Seats available
            <input required type="number" min="0" step="1" value={form.seats_available} onChange={(e) => update('seats_available', e.target.value)} placeholder="120" />
          </label>

          {error && <p className="notice error span-3">{error}</p>}

          <div className="modal-actions span-3">
            <button type="button" className="ghost-btn" onClick={onClose} disabled={busy}>Cancel</button>
            <button type="submit" className="primary flex items-center gap-2" disabled={busy}>
              {busy ? 'Saving…' : initial ? 'Save changes' : 'Create event'}
              {initial ? <Save size={16} /> : <CalendarPlus size={16} />}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
