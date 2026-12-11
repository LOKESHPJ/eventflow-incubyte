import { useState } from 'react';
import { ArrowRight, CalendarDays, MapPin, Search, Sparkles, Ticket } from 'lucide-react';
import type { EventItem, Filters } from '../api';
import { dateParts, formatDateTime, hasStarted, money } from '../lib/format';

const EMPTY_FILTERS: Filters = {
  q: '',
  venue: '',
  category: '',
  min_price: '',
  max_price: '',
  start: '',
  end: '',
};

const TICKER = ['LIVE MUSIC', 'BIG IDEAS', 'THEATRE', 'SPORTS', 'WORKSHOPS', 'COMEDY'];

type Props = {
  events: EventItem[];
  loading: boolean;
  initialFilters: Filters | null;
  onBook: (event: EventItem) => void;
  onApply: (filters: Filters) => void;
  onReset: () => void;
};

export default function Discover({ events, loading, initialFilters, onBook, onApply, onReset }: Props) {
  const [filters, setFilters] = useState<Filters>(() => initialFilters ?? EMPTY_FILTERS);

  const update = (key: keyof Filters, value: string) => setFilters((current) => ({ ...current, [key]: value }));

  function apply(event?: React.FormEvent) {
    event?.preventDefault();
    onApply(filters);
  }

  function reset() {
    setFilters(EMPTY_FILTERS);
    onReset();
  }

  const seatsOnSale = events.reduce((total, event) => total + event.seats_available, 0);

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow"><Sparkles size={13} /> CURATED LIVE EXPERIENCES</p>
          <h1>Life happens<br /><em>out there.</em></h1>
          <p className="hero-sub">Find the events, people and experiences that make your calendar worth opening.</p>
          <form className="searchbar" onSubmit={apply}>
            <Search size={18} />
            <input
              value={filters.q}
              onChange={(e) => update('q', e.target.value)}
              placeholder="Search events, artists, experiences…"
              aria-label="Search events"
            />
            <button type="submit">Search</button>
          </form>
          <div className="hero-proof">
            <span className="proof-dot"></span>
            {events.length} event{events.length === 1 ? '' : 's'} · {seatsOnSale} seats on sale
          </div>
        </div>

        <div className="hero-visual" aria-hidden="true">
          <div className="hero-ring ring-one"></div>
          <div className="hero-ring ring-two"></div>
          <div className="hero-blob"></div>
          <span className="hero-star">✳</span>
          <div className="hero-ticket">
            <div className="hero-ticket-top"><span>ADMIT ONE</span><Ticket size={16} /></div>
            <div className="hero-ticket-name">GOOD<br />THINGS</div>
            <div className="hero-ticket-meta"><span>2026</span><span>ANYWHERE</span></div>
            <div className="barcode"></div>
          </div>
          <span className="hero-chip chip-one">MUSIC</span>
          <span className="hero-chip chip-two">IDEAS</span>
          <span className="hero-chip chip-three">LIVE</span>
        </div>
      </section>

      <div className="ticker" aria-hidden="true">
        <div className="ticker-track">
          {[...TICKER, ...TICKER].map((word, index) => (
            <span key={`${word}-${index}`}>{word}<i>✳</i></span>
          ))}
        </div>
      </div>

      <form className="filters" onSubmit={apply}>
        <div className="filters-head">
          <span>Refine the lineup</span>
          <span className="filters-count">{events.length} result{events.length === 1 ? '' : 's'}</span>
        </div>
        <label className="filter-field">
          Venue
          <input value={filters.venue} onChange={(e) => update('venue', e.target.value)} placeholder="Any venue" />
        </label>
        <label className="filter-field">
          Category
          <input
            value={filters.category}
            onChange={(e) => update('category', e.target.value)}
            placeholder="Music, conference…"
            list="event-categories"
          />
          <datalist id="event-categories">
            <option value="Music" /><option value="Conference" /><option value="Sports" />
            <option value="Theatre" /><option value="Comedy" /><option value="Workshop" />
          </datalist>
        </label>
        <label className="filter-field">
          Min price
          <input type="number" min="0" value={filters.min_price} onChange={(e) => update('min_price', e.target.value)} placeholder="₹0" />
        </label>
        <label className="filter-field">
          Max price
          <input type="number" min="0" value={filters.max_price} onChange={(e) => update('max_price', e.target.value)} placeholder="Any" />
        </label>
        <label className="filter-field">
          From date
          <input type="date" value={filters.start} onChange={(e) => update('start', e.target.value)} />
        </label>
        <label className="filter-field">
          To date
          <input type="date" value={filters.end} onChange={(e) => update('end', e.target.value)} />
        </label>
        <div className="filter-actions">
          <button className="primary" type="submit">Apply filters</button>
          <button className="ghost-btn" type="button" onClick={reset}>Reset</button>
        </div>
      </form>

      <div className="section-heading">
        <div>
          <p className="eyebrow">THE LINEUP</p>
          <h2>Upcoming events <span>({events.length})</span></h2>
        </div>
        <span className="section-note">Sorted soonest first · updated live</span>
      </div>

      {loading && events.length === 0 && (
        <div className="event-grid skeleton-grid" aria-hidden="true">
          {[0, 1, 2].map((item) => <div className="skeleton-card" key={item}></div>)}
        </div>
      )}

      <div className="event-grid">
        {events.map((event, index) => {
          const soldOut = event.seats_available === 0;
          const started = hasStarted(event.starts_at);
          const disabled = soldOut || started;
          const date = dateParts(event.starts_at);
          return (
            <article
              className={`event-card${soldOut ? ' is-soldout' : ''}`}
              key={event.id}
              style={{ animationDelay: `${Math.min(index, 6) * 55}ms` }}
            >
              <div className={`event-art art-${index % 4}`}>
                <div className="art-ring"></div>
                <div className="art-shape"></div>
                <div className="art-top">
                  <span className="category">{event.category}</span>
                  <span className="art-number">{String(index + 1).padStart(2, '0')}</span>
                </div>
                <span className="art-symbol">{['✳', '♫', '◈', '✺'][index % 4]}</span>
                <span className="art-word">{event.name.split(' ')[0]}</span>
                <div className="art-date"><b>{date.day}</b><span>{date.month}</span></div>
                {soldOut && <span className="sold-stamp">Sold out</span>}
              </div>
              <div className="event-info">
                <div className="event-date"><CalendarDays size={13} />{formatDateTime(event.starts_at)}</div>
                <h3>{event.name}</h3>
                <p className="venue"><MapPin size={14} />{event.venue}</p>
                <div className="event-bottom">
                  <div className="price-block">
                    <b>{money(event.ticket_price)}</b>
                    <small>{soldOut ? 'No seats left' : `${event.seats_available} seats`}</small>
                  </div>
                  <button className="book-btn" disabled={disabled} onClick={() => onBook(event)}>
                    {soldOut ? 'Sold out' : started ? 'Started' : 'Book now'} {!disabled && <ArrowRight size={14} />}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {!loading && events.length === 0 && (
        <div className="empty">
          <span className="empty-icon"><Ticket size={26} /></span>
          <h3>No events found</h3>
          <p>Try another search, or clear the filters to see the full lineup.</p>
          <button className="primary" onClick={reset}>Reset filters</button>
        </div>
      )}
    </>
  );
}
