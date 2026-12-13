import { useState } from 'react';
import { ArrowRight, CalendarDays, Heart, MapPin, Search, Sparkles, Ticket } from 'lucide-react';
import type { EventItem, Filters } from '../api';
import { dateParts, formatDateTime, hasStarted } from '../lib/format';
import { availabilityLabel, countdownLabel, featuredEvent, sortEvents, type SortKey } from '../lib/eventView';
import { matchesDateFilter, type DateFilter } from '../lib/discovery';
import { eventImage } from '../lib/eventMedia';

const DATE_FILTERS: { key: DateFilter; label: string }[] = [
  { key: 'all', label: 'All dates' },
  { key: 'today', label: 'Today' },
  { key: 'tomorrow', label: 'Tomorrow' },
  { key: 'weekend', label: 'This weekend' },
  { key: 'month', label: 'This month' },
];

const EMPTY_FILTERS: Filters = {
  q: '',
  venue: '',
  category: '',
  min_price: '',
  max_price: '',
  start: '',
  end: '',
};

const CATEGORY_CARDS = [
  { label: 'Live music', category: 'Music', image: '/categories/live-music.jpg' },
  { label: 'Big ideas', category: 'Conference', image: '/categories/big-ideas.jpg' },
  { label: 'Theatre', category: 'Theatre', image: '/categories/theatre.jpg' },
  { label: 'Sports', category: 'Sports', image: '/categories/sports.jpg' },
  { label: 'Comedy', category: 'Comedy', image: '/categories/comedy.jpg' },
  { label: 'Workshops', category: 'Workshop', image: '/categories/workshops.jpg' },
];

const MOODS = [
  { key: 'electric', label: 'Electric', categories: ['Party', 'Music'], blurb: 'High energy, live sound, late nights.' },
  { key: 'curious', label: 'Curious', categories: ['Conference', 'Workshop'], blurb: 'Learn something, make something.' },
  { key: 'laugh', label: 'Laugh', categories: ['Comedy'], blurb: 'Switch off and laugh out loud.' },
  { key: 'dramatic', label: 'Dramatic', categories: ['Theatre'], blurb: 'Stories that stay with you.' },
  { key: 'competitive', label: 'Competitive', categories: ['Sports'], blurb: 'Live sport, real stakes.' },
  { key: 'hands-on', label: 'Hands-on', categories: ['Workshop'], blurb: 'Make something with your hands.' },
];

type Props = {
  events: EventItem[];
  loading: boolean;
  initialFilters: Filters | null;
  savedIds: number[];
  onBook: (event: EventItem) => void;
  onApply: (filters: Filters) => void;
  onReset: () => void;
  onToggleSave: (id: number) => void;
  onDetails: (event: EventItem) => void;
};

export default function Discover({ events, loading, initialFilters, savedIds, onBook, onApply, onReset, onToggleSave, onDetails }: Props) {
  const [filters, setFilters] = useState<Filters>(() => initialFilters ?? EMPTY_FILTERS);
  const [sort, setSort] = useState<SortKey>('soonest');
  const [quickCategory, setQuickCategory] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');
  const [mood, setMood] = useState(() => localStorage.getItem('eventflow_mood') || '');

  const moodDef = MOODS.find((item) => item.key === mood);

  const update = (key: keyof Filters, value: string) => setFilters((current) => ({ ...current, [key]: value }));

  function apply(event?: React.FormEvent) {
    event?.preventDefault();
    setQuickCategory('');
    setSavedOnly(false);
    onApply(filters);
  }

  function reset() {
    setFilters(EMPTY_FILTERS);
    setQuickCategory('');
    setSavedOnly(false);
    setDateFilter('all');
    setSort('soonest');
    onReset();
  }

  const categoryCounts = events.reduce<Record<string, number>>((counts, event) => {
    counts[event.category] = (counts[event.category] ?? 0) + 1;
    return counts;
  }, {});
  const categories = Object.entries(categoryCounts).sort((a, b) => b[1] - a[1]);
  const visible = sortEvents(events, sort).filter(
    (event) =>
      (!quickCategory || event.category === quickCategory) &&
      (!moodDef || moodDef.categories.includes(event.category)) &&
      (!savedOnly || savedIds.includes(event.id)) &&
      matchesDateFilter(event.starts_at, dateFilter),
  );
  const featured = featuredEvent(visible);
  const reservedEvent = events.find((event) => event.reserved_seating);
  const seatsOnSale = visible.reduce((total, event) => total + event.seats_available, 0);

  function pickCategory(category: string) {
    setQuickCategory(category);
    setSavedOnly(false);
    setMood('');
    localStorage.removeItem('eventflow_mood');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('lineup')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }

  function pickMood(key: string) {
    const next = mood === key ? '' : key;
    setMood(next);
    if (next) localStorage.setItem('eventflow_mood', next);
    else localStorage.removeItem('eventflow_mood');
    setQuickCategory('');
    setSavedOnly(false);
  }

  return (
    <>
      <section className="hero">
        <div className="hero-aurora" aria-hidden="true"></div>
        <div className="hero-copy">
          <p className="eyebrow"><Sparkles size={13} /> THE LIVE SIGNAL · 2026</p>
          <h1>Life happens<br /><em>out there.</em></h1>
          <p className="hero-sub">One signal. Every room. Find the events, people and experiences worth leaving the house for.</p>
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
            {visible.length} event{visible.length === 1 ? '' : 's'} · {seatsOnSale} seats on sale
          </div>
          <div className="hero-signal-row">
            <span>LIVE AVAILABILITY</span>
            <span>SMART MATCH</span>
            <span>NO FAKE URGENCY</span>
          </div>
          {featured && (
            <button type="button" className="hero-featured" onClick={() => onDetails(featured)}>
              <span>Featured · {featured.name}</span>
              <ArrowRight size={14} />
            </button>
          )}
        </div>

        <div className="hero-visual" aria-hidden="true">
          <div className="hero-ring ring-one"></div>
          <div className="hero-ring ring-two"></div>
          <div className="hero-blob"></div>
          <span className="hero-star">✳</span>
          <button
            type="button"
            className="hero-ticket"
            onClick={() => featured && onDetails(featured)}
            disabled={!featured}
            aria-label={featured ? `View details for ${featured.name}` : 'No upcoming events'}
          >
            <div className="hero-ticket-top">
              <span>{featured ? 'FEATURED EVENT' : 'ADMIT ONE'}</span>
              <Ticket size={16} />
            </div>
            <div className={`hero-ticket-name${featured && featured.name.length > 16 ? ' long' : ''}`}>
              {featured ? featured.name : 'GOOD THINGS'}
            </div>
            <div className="hero-ticket-meta">
              <span>{featured ? `${dateParts(featured.starts_at).day} ${dateParts(featured.starts_at).month}` : '2026'}</span>
              <span>{featured ? featured.category : 'ANYWHERE'}</span>
            </div>
            <div className="barcode"></div>
          </button>
          <span className="hero-chip chip-one">MUSIC</span>
          <span className="hero-chip chip-two">IDEAS</span>
          <span className="hero-chip chip-three">LIVE</span>
        </div>
      </section>

      <section className="flow-intel" aria-labelledby="flow-intel-title">
        <div className="flow-intel-copy">
          <p className="eyebrow">FLOW INTELLIGENCE</p>
          <h3 id="flow-intel-title">How are you feeling?</h3>
          <p>Pick a mood. We’ll filter the lineup and surface one real live signal. No fake urgency.</p>
        </div>
        <div className="flow-vibes" role="group" aria-label="Choose a mood">
          {MOODS.map((item, index) => (
            <button
              key={item.key}
              className={mood === item.key ? 'active' : ''}
              onClick={() => pickMood(item.key)}
            >
              <span>{String(index + 1).padStart(2, '0')}</span>
              {item.label}
            </button>
          ))}
          <small>{moodDef?.blurb ?? 'Pick one, or stay open to everything.'}</small>
        </div>
        <div className="flow-signal">
          <span className="signal-label"><i /> LIVE SIGNAL{moodDef ? ` · ${moodDef.label}` : ''}</span>
          <b>{featured?.name ?? 'No events in this mood'}</b>
          <small>{featured ? `${featured.venue} · ${formatDateTime(featured.starts_at)}` : 'Try another mood'}</small>
          <div className="signal-actions">
            <button onClick={() => featured && onDetails(featured)} disabled={!featured}>
              Open event <ArrowRight size={13} />
            </button>
            <button
              className="surprise"
              onClick={() => {
                const pick = visible[Math.floor(Math.random() * visible.length)];
                if (pick) onDetails(pick);
              }}
              disabled={visible.length === 0}
            >
              Surprise me
            </button>
          </div>
        </div>
      </section>

      {reservedEvent && (
        <section className="seat-spotlight">
          <div className="seat-spotlight-copy">
            <p className="eyebrow">NEW · RESERVED SEATING</p>
            <h3>Pick your exact seat, not just a ticket count.</h3>
            <p>Choose your party size first. Smart Match finds a group that stays together, gets the view you want, or fits your budget — and explains why.</p>
          </div>
          <div className="seat-spotlight-side">
            <div className="spotlight-event">
              <span>{dateParts(reservedEvent.starts_at).month} {dateParts(reservedEvent.starts_at).day}</span>
              <b>{reservedEvent.name}</b>
              <small>{reservedEvent.venue}</small>
            </div>
            <button className="primary" onClick={() => onBook(reservedEvent)}>
              Try the seat map <ArrowRight size={14} />
            </button>
          </div>
        </section>
      )}

      <div className="category-marquee">
        <div className="category-track">
          <div className="category-group">
            {CATEGORY_CARDS.map((category, index) => (
              <button
                type="button"
                className="category-card"
                key={category.label}
                onClick={() => pickCategory(category.category)}
                aria-label={`Show ${category.label} events`}
              >
                <img src={category.image} alt="" loading="eager" />
                <span className="category-index">{String(index + 1).padStart(2, '0')}</span>
                <span className="category-arrow"><ArrowRight size={14} /></span>
                <span className="category-label">{category.label}</span>
              </button>
            ))}
          </div>
          <div className="category-group" aria-hidden="true">
            {CATEGORY_CARDS.map((category, index) => (
              <div className="category-card" key={`copy-${category.label}`}>
                <img src={category.image} alt="" loading="eager" />
                <span className="category-index">{String(index + 1).padStart(2, '0')}</span>
                <span className="category-label">{category.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <form className="filters" onSubmit={apply}>
        <div className="filters-head">
          <span>Refine the lineup</span>
          <span className="filters-count">{visible.length} result{visible.length === 1 ? '' : 's'}</span>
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

      <div className="section-heading" id="lineup">
        <div>
          <p className="eyebrow">THE LINEUP</p>
          <h2>Upcoming events <span>({visible.length})</span></h2>
        </div>
        <span className="section-note">Sorted soonest first · updated live</span>
      </div>

      <div className="date-tabs" role="group" aria-label="Filter by date">
        {DATE_FILTERS.map((filter) => (
          <button
            key={filter.key}
            type="button"
            className={dateFilter === filter.key ? 'active' : ''}
            onClick={() => setDateFilter(filter.key)}
            aria-pressed={dateFilter === filter.key}
          >
            {filter.label}
          </button>
        ))}
      </div>

      <div className="quickbar">
        <div className="quick-cats" role="group" aria-label="Filter by category">
          <button type="button" className={!quickCategory ? 'active' : ''} onClick={() => setQuickCategory('')}>
            All <span>{events.length}</span>
          </button>
          {categories.map(([category, count]) => (
            <button
              key={category}
              type="button"
              className={quickCategory === category ? 'active' : ''}
              onClick={() => setQuickCategory(category)}
            >
              {category} <span>{count}</span>
            </button>
          ))}
          <button
            type="button"
            className={savedOnly ? 'active' : ''}
            onClick={() => setSavedOnly((value) => !value)}
            aria-pressed={savedOnly}
          >
            <Heart size={12} fill={savedOnly ? 'currentColor' : 'none'} /> Saved <span>{savedIds.length}</span>
          </button>
        </div>
        <label className="sort-control">
          Sort by
          <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
            <option value="soonest">Soonest first</option>
            <option value="price-low">Price · low to high</option>
            <option value="price-high">Price · high to low</option>
          </select>
        </label>
      </div>

      {loading && events.length === 0 && (
        <div className="event-grid skeleton-grid" aria-hidden="true">
          {[0, 1, 2].map((item) => <div className="skeleton-card" key={item}></div>)}
        </div>
      )}

      <div className="event-grid">
        {visible.map((event, index) => {
          const soldOut = event.seats_available === 0;
          const started = hasStarted(event.starts_at);
          const disabled = soldOut || started;
          const date = dateParts(event.starts_at);
          const spotlight = index === 0;
          const isSaved = savedIds.includes(event.id);
          const photo = eventImage(event.category);
          return (
            <article
              className={`event-card${soldOut ? ' is-soldout' : ''}${spotlight ? ' is-spotlight' : ''}`}
              key={event.id}
              style={{ animationDelay: `${Math.min(index, 6) * 55}ms` }}
            >
              <div className={`event-art art-${index % 4}${photo ? ' has-photo' : ''}`}>
                {photo ? (
                  <img className="event-photo" src={photo} alt="" loading="lazy" />
                ) : (
                  <>
                    <div className="art-ring"></div>
                    <div className="art-shape"></div>
                    <span className="art-symbol">{['✳', '♫', '◈', '✺'][index % 4]}</span>
                  </>
                )}
                <div className="art-top">
                  <span className="category">{event.category}</span>
                  <span className="art-number">{String(index + 1).padStart(2, '0')}</span>
                </div>
                {spotlight && <span className="spotlight-tag art-spotlight">Editor's pick</span>}
                <span className="art-word">{event.name.split(' ')[0]}</span>
                <div className="art-date"><b>{date.day}</b><span>{date.month}</span></div>
                {soldOut && <span className="sold-stamp">Sold out</span>}
              </div>
              <div className="event-info">
                <div className="event-date">
                  <CalendarDays size={13} />
                  {formatDateTime(event.starts_at)}
                  <span className="countdown">{countdownLabel(event.starts_at)}</span>
                </div>
                <div className="title-row">
                  <h3>{event.name}</h3>
                  <button
                    type="button"
                    className={`save-btn${isSaved ? ' saved' : ''}`}
                    onClick={() => onToggleSave(event.id)}
                    aria-label={isSaved ? `Remove ${event.name} from saved events` : `Save ${event.name}`}
                    aria-pressed={isSaved}
                  >
                    <Heart size={15} fill={isSaved ? 'currentColor' : 'none'} />
                  </button>
                </div>
                <p className="venue"><MapPin size={14} />{event.venue}</p>
                {event.reserved_seating && <span className="reserved-badge card">Reserved seating · pick your seat</span>}
                <div className="event-footer">
                  <button type="button" className="details-link" onClick={() => onDetails(event)}>
                    View details <ArrowRight size={12} />
                  </button>
                  <div className="event-bottom">
                    <div className="price-block">
                      <small className={!soldOut && event.seats_available <= 10 ? 'hot' : ''}>
                        {availabilityLabel(event.seats_available)}
                      </small>
                    </div>
                    <button className="book-btn" disabled={disabled} onClick={() => onBook(event)}>
                      {soldOut ? 'Sold out' : started ? 'Started' : event.reserved_seating ? 'Choose seats' : 'Get tickets'} {!disabled && <ArrowRight size={14} />}
                    </button>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {!loading && visible.length === 0 && (
        <div className="empty">
          <span className="empty-icon">{savedOnly ? <Heart size={26} /> : <Ticket size={26} />}</span>
          <h3>
            {savedOnly
              ? 'No saved events yet'
              : dateFilter !== 'all'
                ? 'No events in this date range'
                : 'No events found'}
          </h3>
          <p>
            {savedOnly
              ? 'Tap the heart on an event to keep it here for later.'
              : dateFilter !== 'all'
                ? 'Try a wider date range or show every date.'
                : 'Try another search, or clear the filters to see the full lineup.'}
          </p>
          <button
            className="primary"
            onClick={
              savedOnly
                ? () => { setSavedOnly(false); setQuickCategory(''); }
                : dateFilter !== 'all'
                  ? () => setDateFilter('all')
                  : reset
            }
          >
            {savedOnly ? 'Browse events' : dateFilter !== 'all' ? 'Show all dates' : 'Reset filters'}
          </button>
        </div>
      )}
    </>
  );
}
