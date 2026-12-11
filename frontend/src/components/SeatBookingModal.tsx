import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Accessibility,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  Clock3,
  Eye,
  Footprints,
  Heart,
  MapPin,
  RefreshCcw,
  ShieldCheck,
  Sparkles,
  Ticket,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { Booking, BookingDetail, EventItem, Hold, HoldSeat, Recommendation, Seat, SeatMap, Show } from '../api';
import { request } from '../api';
import { dateParts, formatDateTime, money } from '../lib/format';
import { formatCountdown, selectedTotalCents, toggleSeatId } from '../lib/seats';
import { eventImage } from '../lib/eventMedia';
import {
  dateKey,
  filterShows,
  groupShowsByVenue,
  showDates as buildShowDates,
  showDay,
  showLongDate,
  showMonth,
  showTime,
  showWeekday,
  type PriceFilter,
  type SortKey,
  type TimeFilter,
} from '../lib/showtimes';
import { buildIcs, downloadIcs, plusHours } from '../lib/calendar';
import SeatMapView from './SeatMapView';
import PaymentModal from './PaymentModal';

type Step = 'show' | 'seats' | 'checkout' | 'confirmed';
type SeatPreference = 'together' | 'view' | 'aisle' | 'budget' | 'accessible';

type Props = {
  event: EventItem;
  saved: boolean;
  onToggleSave: (id: number) => void;
  onClose: () => void;
  onBooked: (booking: BookingDetail) => void;
  onViewBookings: () => void;
};

const PREFERENCES: { key: SeatPreference; label: string; blurb: string; icon: LucideIcon }[] = [
  { key: 'together', label: 'Together', blurb: 'Keep the group side by side.', icon: Users },
  { key: 'view', label: 'Best view', blurb: 'Closest, clearest look at the stage.', icon: Eye },
  { key: 'aisle', label: 'Aisle', blurb: 'Easy in and out for everyone.', icon: Footprints },
  { key: 'budget', label: 'Budget', blurb: 'Lowest total for the group.', icon: Wallet },
  { key: 'accessible', label: 'Accessible', blurb: 'Step-free seats for the group.', icon: Accessibility },
];

const STEP_LABELS: { key: Step; label: string }[] = [
  { key: 'show', label: 'Show' },
  { key: 'seats', label: 'Seats' },
  { key: 'checkout', label: 'Checkout' },
];

export default function SeatBookingModal({ event, saved, onToggleSave, onClose, onBooked, onViewBookings }: Props) {
  const [shows, setShows] = useState<Show[]>([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [showId, setShowId] = useState<number | null>(null);
  const [seatMap, setSeatMap] = useState<SeatMap | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [step, setStep] = useState<Step>('show');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hint, setHint] = useState('');
  const [hold, setHold] = useState<Hold | null>(null);
  const [booking, setBooking] = useState<BookingDetail | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [expired, setExpired] = useState(false);
  const [paying, setPaying] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [paidWith, setPaidWith] = useState('');
  const [recommending, setRecommending] = useState(false);
  const [tierFilter, setTierFilter] = useState('all');
  const [recommendation, setRecommendation] = useState<Recommendation | null>(null);
  const [bestsellerIds, setBestsellerIds] = useState<number[]>([]);
  const [reloadToken, setReloadToken] = useState(0);
  const [priceFilter, setPriceFilter] = useState<PriceFilter>('all');
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('all');
  const [sortBy, setSortBy] = useState<SortKey>('soonest');
  const [quantityOpen, setQuantityOpen] = useState(false);
  const [partySize, setPartySize] = useState(2);
  const [pendingSize, setPendingSize] = useState(2);
  const [autoPick, setAutoPick] = useState(false);
  const [preference, setPreference] = useState<SeatPreference>('together');
  const [quantityError, setQuantityError] = useState('');

  const holdRef = useRef<Hold | null>(null);
  const openQuantityRef = useRef(false);
  useEffect(() => { holdRef.current = hold; }, [hold]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    request<Show[]>(`/api/events/${event.id}/shows`)
      .then((list) => {
        if (cancelled) return;
        setShows(list);
        if (list.length === 0) {
          setError('This event has no reserved shows yet. Close this window and book general admission.');
        } else {
          setSelectedDate(dateKey(list[0].starts_at));
          setStep('show');
        }
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError((err as Error).message);
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, [event.id]);

  useEffect(() => {
    if (!showId) return;
    let cancelled = false;
    setLoading(true);
    setError('');
    setSeatMap(null);
    setSelected([]);
    setBestsellerIds([]);
    setRecommendation(null);
    setTierFilter('all');
    setHint('');
    request<SeatMap>(`/api/shows/${showId}/seatmap`)
      .then((map) => {
        if (cancelled) return;
        setSeatMap(map);
        setStep('seats');
        if (openQuantityRef.current) {
          setQuantityOpen(true);
          openQuantityRef.current = false;
        }
      })
      .catch((err) => {
        if (!cancelled) setError((err as Error).message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [showId, reloadToken]);

  const close = useCallback(() => {
    const current = holdRef.current;
    if (current && current.status === 'active') {
      void request(`/api/holds/${current.id}`, { method: 'DELETE' }).catch(() => undefined);
    }
    onClose();
  }, [onClose]);

  useEffect(() => {
    const onKeyDown = (keyEvent: KeyboardEvent) => {
      if (keyEvent.key === 'Escape') {
        if (quantityOpen) setQuantityOpen(false);
        else close();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [close, quantityOpen]);

  useEffect(() => {
    if (!hold || step !== 'checkout') return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [hold, step]);

  const secondsLeft = hold ? Math.max(0, Math.floor((new Date(hold.expires_at).getTime() - now) / 1000)) : 0;

  useEffect(() => {
    if (hold && step === 'checkout' && secondsLeft === 0 && !expired) {
      setExpired(true);
      setError('Your reservation expired and the seats were released. Choose seats again.');
    }
  }, [secondsLeft, hold, step, expired]);

  const showDates = useMemo(() => buildShowDates(shows), [shows]);

  const visibleShows = useMemo(
    () => filterShows(shows, { date: selectedDate, price: priceFilter, time: timeFilter, sort: sortBy }),
    [shows, selectedDate, priceFilter, timeFilter, sortBy],
  );

  const venueGroups = useMemo(() => groupShowsByVenue(visibleShows), [visibleShows]);

  const selectedSeats = useMemo(
    () => (seatMap ? seatMap.seats.filter((seat) => selected.includes(seat.id)) : []),
    [seatMap, selected],
  );
  const seatStory = useMemo(() => {
    if (selectedSeats.length === 0) return null;
    const sorted = [...selectedSeats].sort((a, b) =>
      a.section_id - b.section_id || a.row_label.localeCompare(b.row_label) || a.seat_number - b.seat_number);
    const first = sorted[0];
    const sameRow = sorted.every((seat) => seat.section_id === first.section_id && seat.row_label === first.row_label);
    const together = sameRow && sorted.every((seat, index) => index === 0 || seat.seat_number === sorted[index - 1].seat_number + 1);
    const avgView = Math.round(sorted.reduce((sum, seat) => sum + seat.view_score, 0) / sorted.length * 100);
    const viewText = avgView >= 85
      ? 'Close, clear view of the stage.'
      : avgView >= 65
        ? 'Balanced view with a comfortable angle.'
        : 'Budget-friendly view toward the side.';
    return {
      title: `${first.section_name} · Row ${first.row_label}`,
      text: together
        ? `${sorted.length} seats side by side. ${viewText}`
        : sameRow
          ? `Same row with a small gap. ${viewText}`
          : `Split across rows. ${viewText} Smart Match can bring the group together.`,
      avgView,
      together,
      sameRow,
    };
  }, [selectedSeats]);
  const totalCents = useMemo(
    () => (seatMap ? selectedTotalCents(selected, seatMap.seats) : 0),
    [seatMap, selected],
  );
  const tierOptions = useMemo(
    () => (seatMap ? [...new Set(seatMap.seats.map((seat) => seat.tier))] : []),
    [seatMap],
  );
  const holdGroups = useMemo(() => {
    const groups = new Map<string, HoldSeat[]>();
    for (const seat of hold?.seats ?? []) {
      groups.set(seat.tier, [...(groups.get(seat.tier) ?? []), seat]);
    }
    return [...groups.entries()];
  }, [hold]);

  const isGeneral = seatMap?.show.booking_mode === 'general';
  const generalEvent = shows.length > 0 && shows.every((show) => show.booking_mode === 'general');

  const preferenceSeats = useMemo(
    () => (seatMap && !isGeneral
      ? seatMap.seats.filter((seat) =>
        (tierFilter === 'all' || seat.tier === tierFilter) &&
        (preference !== 'accessible' || seat.kind === 'accessible'))
      : []),
    [seatMap, tierFilter, preference, isGeneral],
  );
  const availablePreferenceSeats = preferenceSeats.filter((seat) => seat.status === 'available');
  const generalPriceCents = isGeneral
    ? (seatMap?.show.min_price_cents || Math.round(event.ticket_price * 100))
    : 0;
  const priceFrom = isGeneral
    ? generalPriceCents
    : (availablePreferenceSeats.length ? availablePreferenceSeats : preferenceSeats).reduce(
      (min, seat) => (min === 0 || seat.price_cents < min ? seat.price_cents : min),
      0,
    );
  const cheapestTier = availablePreferenceSeats.reduce<Seat | null>(
    (best, seat) => (!best || seat.price_cents < best.price_cents ? seat : best),
    null,
  );
  const quantityTierLabel = isGeneral
    ? 'STANDING ROOM'
    : tierFilter === 'all'
      ? (preference === 'accessible' ? 'ACCESSIBLE' : (cheapestTier?.tier ?? 'BEST AVAILABLE')).toUpperCase()
      : tierFilter.toUpperCase();
  const remaining = Math.max(0, partySize - selected.length);

  const currentShow = seatMap?.show ?? shows.find((show) => show.id === showId) ?? null;
  const sameDayShows = useMemo(() => {
    if (!currentShow) return [];
    return shows
      .filter((show) => show.venue_id === currentShow.venue_id && dateKey(show.starts_at) === dateKey(currentShow.starts_at))
      .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());
  }, [shows, currentShow]);

  const stepIndex = step === 'show' ? 0 : step === 'seats' ? 1 : 2;

  function chooseShow(show: Show) {
    const same = show.id === showId && !!seatMap;
    setSelected([]);
    setBestsellerIds([]);
    setRecommendation(null);
    setQuantityError('');
    setError('');
    setHint('');
    setPartySize(2);
    setPendingSize(2);
    setAutoPick(false);
    setPreference('together');
    setPaidWith('');
    setPaymentOpen(false);

    if (show.booking_mode === 'general') {
      setShowId(null);
      setSeatMap({
        show,
        sections: [],
        seats: [],
        stage_label: 'STANDING ROOM',
        layout_key: 'standing',
        hold_minutes: 10,
        max_tickets: 10,
      });
      setStep('seats');
      setQuantityOpen(true);
      return;
    }

    setShowId(show.id);
    setStep('seats');
    if (same) setQuantityOpen(true);
    else openQuantityRef.current = true;
  }

  function toggle(seat: Seat) {
    if (!seatMap) return;
    if (!selected.includes(seat.id) && selected.length >= partySize) {
      setHint(`You chose ${partySize} seat${partySize === 1 ? '' : 's'}. Remove one to add another.`);
      return;
    }
    setSelected((ids) => toggleSeatId(ids, seat.id, partySize));
    setHint('');
    setRecommendation(null);
  }

  async function autoPickSeats(size: number, fromModal = true) {
    if (!seatMap) return;
    setRecommending(true);
    setQuantityError('');
    try {
      const params = new URLSearchParams({ tickets: String(size), preference });
      if (tierFilter !== 'all') params.set('tier', tierFilter);
      const next = await request<Recommendation>(`/api/shows/${seatMap.show.id}/recommendations?${params.toString()}`);
      setSelected(next.seat_ids);
      setBestsellerIds(next.seat_ids);
      setRecommendation(next);
      setQuantityOpen(false);
    } catch (err) {
      const message = (err as Error).message;
      if (fromModal) {
        setQuantityError(message);
        setQuantityOpen(true);
      } else {
        setError(message);
      }
    } finally {
      setRecommending(false);
    }
  }

  function confirmQuantity() {
    const size = Math.min(10, Math.max(1, pendingSize));
    setPartySize(size);
    setQuantityOpen(false);
    setQuantityError('');
    if (isGeneral) {
      setSelected([]);
      setBestsellerIds([]);
      setRecommendation(null);
      setStep('checkout');
      return;
    }
    setSelected((ids) => ids.slice(0, size));
    if (autoPick) {
      void autoPickSeats(size);
    } else {
      setBestsellerIds([]);
      setRecommendation(null);
    }
  }

  async function reserve() {
    if (!seatMap || selected.length !== partySize) return;
    setPaying(true);
    setError('');
    setHint('');
    try {
      const key = typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `hold-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const next = await request<Hold>(`/api/shows/${seatMap.show.id}/holds`, {
        method: 'POST',
        headers: { 'Idempotency-Key': key },
        body: JSON.stringify({ seat_ids: selected }),
      });
      setHold(next);
      setNow(Date.now());
      setExpired(false);
      setStep('checkout');
    } catch (err) {
      setError((err as Error).message);
      setSelected([]);
      setBestsellerIds([]);
      setRecommendation(null);
      setReloadToken((token) => token + 1);
    } finally {
      setPaying(false);
    }
  }

  async function pay() {
    if (isGeneral) {
      setPaying(true);
      setError('');
      try {
        const created = await request<Booking>(`/api/events/${event.id}/book`, {
          method: 'POST',
          body: JSON.stringify({ tickets: partySize }),
        });
        const detail = await request<BookingDetail>(`/api/bookings/${created.id}`);
        setBooking(detail);
        setHold(null);
        setStep('confirmed');
        onBooked(detail);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setPaying(false);
      }
      return;
    }
    if (!hold) return;
    setPaying(true);
    setError('');
    try {
      const detail = await request<BookingDetail>(`/api/holds/${hold.id}/confirm`, { method: 'POST' });
      setBooking(detail);
      setHold(null);
      setStep('confirmed');
      onBooked(detail);
    } catch (err) {
      const message = (err as Error).message;
      setError(message);
      if (message.toLowerCase().includes('expired')) setExpired(true);
    } finally {
      setPaying(false);
    }
  }

  async function releaseCurrentHold() {
    const current = hold;
    setHold(null);
    setExpired(false);
    setNow(Date.now());
    if (current && current.status === 'active') {
      try {
        await request(`/api/holds/${current.id}`, { method: 'DELETE' });
      } catch {
        // The server also expires holds automatically; releasing is best effort here.
      }
    }
  }

  async function backToSeats() {
    if (isGeneral) {
      setStep('seats');
      setQuantityOpen(true);
      setError('');
      return;
    }
    await releaseCurrentHold();
    setStep('seats');
    setSelected([]);
    setBestsellerIds([]);
    setError('');
    setHint('');
    setRecommendation(null);
    setQuantityOpen(false);
    setReloadToken((token) => token + 1);
  }

  function changeShow() {
    setStep('show');
    setShowId(null);
    setSeatMap(null);
    setSelected([]);
    setBestsellerIds([]);
    setRecommendation(null);
    setQuantityOpen(false);
    setError('');
    setHint('');
  }

  function openQuantity() {
    setPendingSize(partySize);
    setQuantityError('');
    setQuantityOpen(true);
  }

  function addToCalendar() {
    if (!booking) return;
    const start = booking.show_starts_at ?? seatMap?.show.starts_at ?? event.starts_at;
    downloadIcs(
      `eventflow-${booking.reference}.ics`,
      buildIcs({
        title: event.name,
        start,
        end: plusHours(start, 2),
        location: booking.venue_name ?? event.venue,
        description: `${booking.reference} · ${booking.items.map((item) => item.seat_label).join(', ')} · EventFlow`,
        uid: `booking-${booking.id}@eventflow`,
      }),
    );
  }

  return (
    <div className="modal-backdrop seat-backdrop" onMouseDown={close}>
      <section
        className="seat-flow"
        role="dialog"
        aria-modal="true"
        aria-labelledby="seat-flow-title"
        onMouseDown={(mouseEvent) => mouseEvent.stopPropagation()}
      >
        <header className="seat-flow-head">
          <div className="seat-flow-title">
            <p className="eyebrow">
              {step === 'confirmed' ? 'BOOKING CONFIRMED' : step === 'checkout' ? 'CHECKOUT' : step === 'seats' ? (isGeneral ? 'STEP 2 · YOUR TICKETS' : 'STEP 3 · SELECT SEATS') : 'RESERVED SEATING'}
            </p>
            <h2 id="seat-flow-title">{event.name}</h2>
            <span>{event.venue} · {event.category}</span>
          </div>

          {step === 'checkout' || step === 'confirmed' ? (
            <ol className="seat-steps" aria-label="Booking progress">
              {STEP_LABELS.map((item, index) => (
                <li key={item.key} className={`${index === stepIndex ? 'active' : ''}${index < stepIndex || step === 'confirmed' ? ' done' : ''}`}>
                  <span>{index < stepIndex || step === 'confirmed' ? '✓' : index + 1}</span>
                  {item.label}
                </li>
              ))}
            </ol>
          ) : (
            <span className="seat-flow-mode">{step === 'show' ? 'CHOOSE A SHOWTIME' : 'PICK YOUR SEATS'}</span>
          )}

          <div className="seat-flow-right">
            {step === 'checkout' && hold && (
              <span className={`hold-clock${secondsLeft <= 60 ? ' urgent' : ''}${expired ? ' expired' : ''}`} role="timer" aria-live="off">
                <Clock3 size={14} /> {expired ? 'Expired' : formatCountdown(secondsLeft)}
              </span>
            )}
            <button className="icon-btn" onClick={close} aria-label="Close seat selection"><X size={18} /></button>
          </div>
        </header>

        {error && (
          <div className="notice error seat-notice" role="alert">
            <span>{error}</span>
            <button onClick={() => setError('')} aria-label="Dismiss"><X size={15} /></button>
          </div>
        )}

        <div className="seat-flow-body">
          {loading && !seatMap && step !== 'confirmed' && (
            <div className="seat-loading" role="status">
              <span className="seat-loading-dot" />
              <p>Opening the venue map…</p>
            </div>
          )}

          {!loading && step === 'show' && (
            <div className="bms-show-page">
              <div className="bms-show-lead">
                <p className="eyebrow">STEP 1 · CHOOSE A SHOWTIME</p>
                <h3>Pick a time. Then tell us who’s coming.</h3>
                <p>
                  {generalEvent
                    ? 'This is a standing-room event. Choose your party size, then confirm — no assigned seats.'
                    : 'Party size comes first. Smart Match finds seats that keep your group together.'}
                </p>
              </div>
              <div className="bms-date-strip" role="tablist" aria-label="Show dates">
                {showDates.map((date) => (
                  <button
                    key={date.key}
                    role="tab"
                    aria-selected={selectedDate === date.key}
                    className={`bms-date${selectedDate === date.key ? ' active' : ''}`}
                    onClick={() => setSelectedDate(date.key)}
                  >
                    <span>{showWeekday(date.iso)}</span>
                    <b>{showDay(date.iso)}</b>
                    <span>{showMonth(date.iso)}</span>
                  </button>
                ))}
              </div>

              <div className="bms-filter-bar">
                <label>
                  <span>Price range</span>
                  <select value={priceFilter} onChange={(changeEvent) => setPriceFilter(changeEvent.target.value as PriceFilter)}>
                    <option value="all">All prices</option>
                    <option value="low">Under ₹2,000</option>
                    <option value="mid">₹2,000 – ₹3,000</option>
                    <option value="high">Above ₹3,000</option>
                  </select>
                </label>
                <label>
                  <span>Preferred time</span>
                  <select value={timeFilter} onChange={(changeEvent) => setTimeFilter(changeEvent.target.value as TimeFilter)}>
                    <option value="all">Any time</option>
                    <option value="evening">Evening · 5–9 pm</option>
                    <option value="night">Late · after 9 pm</option>
                  </select>
                </label>
                <label>
                  <span>Sort by</span>
                  <select value={sortBy} onChange={(changeEvent) => setSortBy(changeEvent.target.value as SortKey)}>
                    <option value="soonest">Soonest first</option>
                    <option value="price">Price · low to high</option>
                  </select>
                </label>
                <span className="bms-filter-count">{visibleShows.length} showtime{visibleShows.length === 1 ? '' : 's'}</span>
              </div>

              <div className="bms-venue-list">
                {venueGroups.map((group) => (
                  <article className="bms-venue-row" key={group.venueId}>
                    <span className="bms-venue-logo">{group.name.slice(0, 1).toUpperCase()}</span>
                    <div className="bms-venue-main">
                      <div className="bms-venue-head">
                        <b>{group.name}</b>
                        <span className="bms-cancel"><RefreshCcw size={11} /> Free cancellation before start</span>
                      </div>
                      <span className="bms-venue-address"><MapPin size={12} /> {group.address || event.venue}</span>
                      <div className="bms-showtimes">
                        {group.shows.map((show) => (
                          <button key={show.id} className="bms-showtime" onClick={() => chooseShow(show)}>
                            <b>{showTime(show.starts_at)}</b>
                            <small>{show.booking_mode === 'general' ? 'Standing' : 'Reserved'}</small>
                          </button>
                        ))}
                      </div>
                    </div>
                    <button
                      className={`bms-heart${saved ? ' saved' : ''}`}
                      onClick={() => onToggleSave(event.id)}
                      aria-label={saved ? `Remove ${event.name} from saved events` : `Save ${event.name}`}
                      aria-pressed={saved}
                    >
                      <Heart size={17} fill={saved ? 'currentColor' : 'none'} />
                    </button>
                  </article>
                ))}

                {visibleShows.length === 0 && (
                  <div className="empty">
                    <span className="empty-icon"><Ticket size={24} /></span>
                    <h3>No showtimes match</h3>
                    <p>Try another date or clear a filter.</p>
                    <button className="ghost-btn" onClick={() => { setPriceFilter('all'); setTimeFilter('all'); }}>Clear filters</button>
                  </div>
                )}
              </div>
            </div>
          )}

          {!loading && step === 'seats' && seatMap && !isGeneral && (
            <div className="seat-stage">
              <div className="seat-stage-main">
                <div className="bms-seat-head">
                  <button className="bms-back" onClick={changeShow} aria-label="Back to showtimes"><ArrowLeft size={18} /></button>
                  <div className="bms-seat-title">
                    <b>{event.name}</b>
                    <span>{seatMap.show.venue_name} · {showLongDate(seatMap.show.starts_at)} | {showTime(seatMap.show.starts_at)}</span>
                  </div>
                  <div className="bms-showtime-pills" role="group" aria-label="Showtimes at this venue">
                    {sameDayShows.map((show) => (
                      <button
                        key={show.id}
                        className={show.id === seatMap.show.id ? 'active' : ''}
                        onClick={() => chooseShow(show)}
                      >
                        {showTime(show.starts_at)}
                        <small>{show.booking_mode === 'general' ? 'Standing' : 'Reserved'}</small>
                      </button>
                    ))}
                  </div>
                  <div className="bms-seat-actions">
                    <span className="bms-party">
                      {partySize} seat{partySize === 1 ? '' : 's'}
                      <button onClick={openQuantity}>Change</button>
                    </span>
                    <label className="tier-select">
                      Tier
                      <select
                        value={tierFilter}
                        onChange={(changeEvent) => {
                          setTierFilter(changeEvent.target.value);
                          setSelected([]);
                          setBestsellerIds([]);
                          setRecommendation(null);
                          setHint('');
                        }}
                      >
                        <option value="all">All tiers</option>
                        {tierOptions.map((tier) => <option key={tier} value={tier}>{tier}</option>)}
                      </select>
                    </label>
                  </div>
                </div>

                {recommendation && (
                  <p className="rec-note" role="status"><Sparkles size={14} /> {recommendation.reason}</p>
                )}

                <SeatMapView
                  map={seatMap}
                  selected={selected}
                  tierFilter={tierFilter}
                  bestseller={bestsellerIds}
                  onToggle={toggle}
                />
              </div>

              <aside className="seat-summary">
                <div className="summary-top">
                  <span className="eyebrow">YOUR SELECTION</span>
                  <span className="summary-count">{selected.length} / {partySize}</span>
                </div>
                {selectedSeats.length === 0 ? (
                  <div className="summary-empty">
                    <Ticket size={20} />
                    <p>Choose {partySize} seat{partySize === 1 ? '' : 's'} on the map. Green is available.</p>
                  </div>
                ) : (
                  <div className="seat-chips">
                    {selectedSeats.map((seat) => (
                      <button key={seat.id} className="seat-chip" onClick={() => toggle(seat)} aria-label={`Remove ${seat.seat_label}`}>
                        <span>{seat.seat_label}</span>
                        <small>{seat.tier} · {money(seat.price_cents / 100)}</small>
                        <X size={12} />
                      </button>
                    ))}
                  </div>
                )}
                {hint && <p className="seat-hint" role="status">{hint}</p>}
                {seatStory && (
                  <div className="seat-story">
                    <span className="eyebrow">SEAT STORY</span>
                    <b>{seatStory.title}</b>
                    <p>{seatStory.text}</p>
                    <div className="story-metrics">
                      <span><Eye size={12} /> {seatStory.avgView}/100 view</span>
                      <span><Users size={12} /> {seatStory.together ? 'Together' : 'Split group'}</span>
                    </div>
                  </div>
                )}
                <div className="summary-total">
                  <span>Total <small>All fees included</small></span>
                  <b>{money(totalCents / 100)}</b>
                </div>
                <button className="primary wide" onClick={reserve} disabled={remaining > 0 || paying}>
                  {paying ? 'Holding…' : remaining > 0 ? `Select ${remaining} more seat${remaining === 1 ? '' : 's'}` : <>Hold {partySize} seat{partySize === 1 ? '' : 's'} <ArrowRight size={15} /></>}
                </button>
                <button className="ghost-btn wide summary-change" onClick={openQuantity}>Change seat count</button>
                <button
                  className="ghost-btn wide summary-match"
                  onClick={() => { void autoPickSeats(partySize, false); }}
                  disabled={recommending}
                >
                  <Sparkles size={13} /> {recommending ? 'Matching…' : `Smart Match · ${PREFERENCES.find((item) => item.key === preference)?.label}`}
                </button>
                <ul className="trust-row">
                  <li><ShieldCheck size={13} /> Held for {seatMap.hold_minutes} minutes</li>
                  <li><RefreshCcw size={13} /> Release any time</li>
                </ul>
              </aside>
            </div>
          )}

          {!loading && step === 'seats' && seatMap && isGeneral && (
            <div className="general-stage">
              <div className="general-stage-card">
                <p className="eyebrow">STEP 2 · YOUR PARTY</p>
                <h3>Standing room</h3>
                <p>This is a general-admission event. There are no assigned seats; choose your party size and arrive early for the best spot.</p>
                <div className="general-stage-meta">
                  <span><MapPin size={13} /> {seatMap.show.venue_name}</span>
                  <span><CalendarDays size={13} /> {formatDateTime(seatMap.show.starts_at)}</span>
                </div>
                <button className="primary" onClick={openQuantity}>
                  {partySize} ticket{partySize === 1 ? '' : 's'} · Change
                </button>
                <button className="ghost-btn general-stage-back" onClick={changeShow}>
                  <ArrowLeft size={13} /> Back to showtimes
                </button>
              </div>
            </div>
          )}

          {!loading && step === 'checkout' && seatMap && isGeneral && (
            <div className="checkout-grid">
              <div className="checkout-main">
                <p className="eyebrow">STEP 3 · CHECKOUT</p>
                <h3>Review &amp; confirm</h3>
                <div className="checkout-event">
                  <span className="checkout-date"><b>{dateParts(seatMap.show.starts_at).day}</b>{dateParts(seatMap.show.starts_at).month}</span>
                  <div>
                    <b>{event.name}</b>
                    <span><CalendarDays size={13} /> {formatDateTime(seatMap.show.starts_at)}</span>
                    <span><MapPin size={13} /> {seatMap.show.venue_name}</span>
                  </div>
                </div>

                <div className="checkout-seats">
                  <div className="checkout-group">
                    <div className="checkout-group-head">
                      <span>General admission</span>
                      <small>{partySize} × {money(priceFrom / 100)}</small>
                    </div>
                    <div className="checkout-seat-labels">
                      <span>Standing room</span>
                      <span>No assigned seat</span>
                    </div>
                  </div>
                </div>

                <div className="pay-box">
                  <ShieldCheck size={20} />
                  <div>
                    <b>Simulated payment</b>
                    <p>This demo never charges a card and stores no payment details. Your booking is confirmed instantly.</p>
                  </div>
                  <span className="demo-pill">DEMO</span>
                </div>
              </div>

              <aside className="checkout-side">
                <div className="price-lines">
                  <div><span>Tickets ({partySize})</span><b>{money((priceFrom * partySize) / 100)}</b></div>
                  <div><span>Booking fee</span><b>{money(0)}</b></div>
                  <div><span>Taxes</span><b>Included</b></div>
                  <div className="grand"><span>Total</span><b>{money((priceFrom * partySize) / 100)}</b></div>
                </div>
                <div className="checkout-clock">
                  <Ticket size={15} />
                  <span>Standing room · arrive early</span>
                </div>
                <button className="primary wide" onClick={() => setPaymentOpen(true)} disabled={paying}>
                  {paying ? 'Confirming…' : <>Pay {money((priceFrom * partySize) / 100)} <ArrowRight size={15} /></>}
                </button>
                <button className="ghost-btn wide" onClick={backToSeats} disabled={paying}>Change quantity</button>
                <p className="tiny-note">By confirming you agree to the demo booking terms. General admission has no assigned seat.</p>
              </aside>
            </div>
          )}

          {!loading && step === 'checkout' && hold && seatMap && !isGeneral && (
            <div className="checkout-grid">
              <div className="checkout-main">
                <p className="eyebrow">STEP 3 · CHECKOUT</p>
                <h3>Review &amp; pay</h3>
                <div className="checkout-event">
                  <span className="checkout-date"><b>{dateParts(seatMap.show.starts_at).day}</b>{dateParts(seatMap.show.starts_at).month}</span>
                  <div>
                    <b>{event.name}</b>
                    <span><CalendarDays size={13} /> {formatDateTime(seatMap.show.starts_at)}</span>
                    <span><MapPin size={13} /> {seatMap.show.venue_name}</span>
                  </div>
                </div>

                <div className="checkout-seats">
                  {holdGroups.map(([tier, seats]) => (
                    <div className="checkout-group" key={tier}>
                      <div className="checkout-group-head">
                        <span>{tier}</span>
                        <small>{seats.length} × {money(seats[0].price_cents / 100)}</small>
                      </div>
                      <div className="checkout-seat-labels">
                        {seats.map((seat) => <span key={seat.show_seat_id}>{seat.seat_label}</span>)}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pay-box">
                  <ShieldCheck size={20} />
                  <div>
                    <b>Simulated payment</b>
                    <p>This demo never charges a card and stores no payment details. Your booking is confirmed instantly.</p>
                  </div>
                  <span className="demo-pill">DEMO</span>
                </div>

                {expired && (
                  <div className="notice error">
                    <span>This hold expired and the seats were released. Choose again to restart the countdown.</span>
                  </div>
                )}
              </div>

              <aside className="checkout-side">
                <div className="price-lines">
                  <div><span>Seats ({hold.seats.length})</span><b>{money(hold.total_cents / 100)}</b></div>
                  <div><span>Booking fee</span><b>{money(0)}</b></div>
                  <div><span>Taxes</span><b>Included</b></div>
                  <div className="grand"><span>Total</span><b>{money(hold.total_cents / 100)}</b></div>
                </div>
                <div className={`checkout-clock${secondsLeft <= 60 ? ' urgent' : ''}${expired ? ' expired' : ''}`}>
                  <Clock3 size={15} />
                  <span>{expired ? 'Reservation expired' : `Seats held for ${formatCountdown(secondsLeft)}`}</span>
                </div>
                <button className="primary wide" onClick={() => setPaymentOpen(true)} disabled={paying || expired}>
                  {paying ? 'Confirming…' : <>Pay {money(hold.total_cents / 100)} <ArrowRight size={15} /></>}
                </button>
                <button className="ghost-btn wide" onClick={backToSeats} disabled={paying}>Choose different seats</button>
                <p className="tiny-note">By confirming you agree to the demo booking terms. Tickets are issued instantly and can be cancelled from My bookings.</p>
              </aside>
            </div>
          )}

          {step === 'confirmed' && booking && (
            <div className="seat-confirm">
              <span className="confirm-check"><CheckCircle2 size={28} /></span>
              <p className="eyebrow">BOOKING CONFIRMED</p>
              <h3>You’re in.</h3>
              <p className="confirm-sub">Tickets are saved to My bookings and ready at the door.</p>

              <div className="confirm-facts">
                <div><span>Reference</span><b>{booking.reference}</b></div>
                <div><span>Tickets</span><b>{booking.tickets}</b></div>
                <div><span>Total</span><b>{money(booking.total_price)}</b></div>
              </div>

              <div className="confirm-event">
                <span className="checkout-date"><b>{dateParts(booking.show_starts_at ?? seatMap?.show.starts_at ?? event.starts_at).day}</b>{dateParts(booking.show_starts_at ?? seatMap?.show.starts_at ?? event.starts_at).month}</span>
                <div>
                  <b>{event.name}</b>
                  <span><CalendarDays size={13} /> {formatDateTime(booking.show_starts_at ?? seatMap?.show.starts_at ?? event.starts_at)}</span>
                  <span><MapPin size={13} /> {booking.venue_name ?? seatMap?.show.venue_name ?? event.venue}</span>
                </div>
              </div>

              {booking.items.length === 0 ? (
                <div className="general-confirm-note">
                  <Ticket size={20} />
                  <div>
                    <b>General admission</b>
                    <span>No assigned seat. Show {booking.reference} at the door and arrive early.</span>
                  </div>
                </div>
              ) : (
                <div className="ticket-stack">
                  {booking.items.map((item) => (
                    <div className="mini-ticket" key={item.ticket_code}>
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
              )}

              <div className="modal-actions confirm-actions">
                <button className="ghost-btn" onClick={addToCalendar}><CalendarPlus size={15} /> Add to calendar</button>
                <button className="ghost-btn" onClick={close}>Done</button>
                <button className="primary" onClick={onViewBookings}>View my bookings <ArrowRight size={15} /></button>
              </div>
              {paidWith && (
                <p className="confirm-note"><ShieldCheck size={15} /> Paid with card ending {paidWith}.</p>
              )}
            </div>
          )}
        </div>

        {quantityOpen && seatMap && step === 'seats' && (
          <div className="quantity-backdrop" role="dialog" aria-modal="true" aria-labelledby="quantity-title">
            <section className="quantity-card">
              <button className="quantity-close" onClick={() => setQuantityOpen(false)} aria-label="Close seat count"><X size={17} /></button>
              <p className="eyebrow quantity-eyebrow">STEP 2 · YOUR PARTY</p>
              <h3 id="quantity-title">{isGeneral ? 'How many tickets?' : 'How many seats?'}</h3>
              <div className="quantity-art" aria-hidden="true">
                <svg viewBox="0 0 220 92">
                  {Array.from({ length: 10 }, (_, index) => {
                    const row = Math.floor(index / 5);
                    const column = index % 5;
                    const x = 58 + column * 24;
                    const y = 30 + row * 26;
                    const active = index < pendingSize;
                    if (isGeneral) {
                      return (
                        <circle
                          key={index}
                          cx={x + 9}
                          cy={y + 9}
                          r={7}
                          fill={active ? '#d8ff6a' : '#fffdf8'}
                          stroke="#123c2e"
                          strokeWidth={active ? 1.8 : 1}
                        />
                      );
                    }
                    return (
                      <g key={index}>
                        <rect
                          x={x}
                          y={y}
                          width={18}
                          height={18}
                          rx={4}
                          fill={active ? '#d8ff6a' : '#fffdf8'}
                          stroke="#123c2e"
                          strokeWidth={active ? 1.8 : 1}
                        />
                        {active && (
                          <path d={`M ${x + 4} ${y + 9} l 3 3 l 5.5 -6.5`} fill="none" stroke="#123c2e" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                        )}
                      </g>
                    );
                  })}
                  <text x="110" y="88" textAnchor="middle" className="quantity-art-label">
                    {pendingSize} {isGeneral ? 'ticket' : 'seat'}{pendingSize === 1 ? '' : 's'} · {quantityTierLabel}
                  </text>
                </svg>
              </div>
              <div className="quantity-numbers" role="group" aria-label={`Number of ${isGeneral ? 'tickets' : 'seats'}`}>
                {Array.from({ length: 10 }, (_, index) => index + 1).map((size) => (
                  <button
                    key={size}
                    className={pendingSize === size ? 'active' : ''}
                    onClick={() => setPendingSize(size)}
                    aria-pressed={pendingSize === size}
                  >
                    {size}
                  </button>
                ))}
              </div>
              {!isGeneral && (
                <div className="quantity-preferences">
                  <span>Smart Match by</span>
                  <div className="preference-pills" role="group" aria-label="Smart Match preference">
                    {PREFERENCES.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.key}
                          className={preference === item.key ? 'active' : ''}
                          onClick={() => setPreference(item.key)}
                          aria-pressed={preference === item.key}
                        >
                          <Icon size={12} /> {item.label}
                        </button>
                      );
                    })}
                  </div>
                  <small>{PREFERENCES.find((item) => item.key === preference)?.blurb}</small>
                </div>
              )}
              <div className="quantity-tier">
                <span>{quantityTierLabel}</span>
                <b>{money(priceFrom / 100)}</b>
                <small>Available</small>
              </div>
              {!isGeneral && (
                <label className="quantity-bestseller">
                  <span>Let</span>
                  <input
                    type="checkbox"
                    checked={autoPick}
                    onChange={(changeEvent) => setAutoPick(changeEvent.target.checked)}
                    aria-label="Let Smart Match pick the seats"
                  />
                  <b>Smart Match</b>
                  <span>pick the best seats for my group — same price.</span>
                </label>
              )}
              {quantityError && <p className="quantity-error" role="alert">{quantityError}</p>}
              <button className="quantity-cta" onClick={confirmQuantity} disabled={recommending}>
                {recommending ? 'Finding seats…' : isGeneral ? 'Continue' : 'Select Seats'}
              </button>
            </section>
          </div>
        )}

        {paymentOpen && seatMap && (
          <PaymentModal
            amountCents={isGeneral ? priceFrom * partySize : (hold?.total_cents ?? 0)}
            busy={paying}
            onClose={() => setPaymentOpen(false)}
            onPaid={(last4) => {
              setPaidWith(last4);
              setPaymentOpen(false);
              void pay();
            }}
          />
        )}
      </section>
    </div>
  );
}
