import type { Show } from '../api';

export type PriceFilter = 'all' | 'low' | 'mid' | 'high';
export type TimeFilter = 'all' | 'evening' | 'night';
export type SortKey = 'soonest' | 'price';

export type ShowFilters = {
  date: string;
  price: PriceFilter;
  time: TimeFilter;
  sort: SortKey;
};

export const dateKey = (iso: string) => new Date(iso).toLocaleDateString('en-CA');

export const showWeekday = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { weekday: 'short' }).toUpperCase();

export const showDay = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: '2-digit' });

export const showMonth = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { month: 'short' }).toUpperCase();

export const showTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }).toUpperCase();

export const showLongDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

export function showDates(shows: Show[]) {
  const dates = new Map<string, { key: string; iso: string; count: number }>();
  for (const show of shows) {
    const key = dateKey(show.starts_at);
    const current = dates.get(key);
    dates.set(key, { key, iso: current?.iso ?? show.starts_at, count: (current?.count ?? 0) + 1 });
  }
  return [...dates.values()].sort((a, b) => a.key.localeCompare(b.key));
}

export function filterShows(shows: Show[], filters: ShowFilters): Show[] {
  const filtered = shows.filter((show) => {
    if (dateKey(show.starts_at) !== filters.date) return false;
    const minPrice = (show.min_price_cents ?? 0) / 100;
    if (filters.price === 'low' && minPrice >= 2000) return false;
    if (filters.price === 'mid' && (minPrice < 2000 || minPrice > 3000)) return false;
    if (filters.price === 'high' && minPrice <= 3000) return false;
    const hour = new Date(show.starts_at).getHours();
    if (filters.time === 'evening' && (hour < 17 || hour >= 21)) return false;
    if (filters.time === 'night' && hour < 21) return false;
    return true;
  });

  return filtered.sort((a, b) => {
    if (filters.sort === 'price') return (a.min_price_cents ?? 0) - (b.min_price_cents ?? 0);
    return new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime();
  });
}

export type VenueGroup = {
  venueId: number;
  name: string;
  address: string;
  shows: Show[];
};

export function groupShowsByVenue(shows: Show[]): VenueGroup[] {
  const groups = new Map<number, VenueGroup>();
  for (const show of shows) {
    const current = groups.get(show.venue_id);
    if (current) current.shows.push(show);
    else groups.set(show.venue_id, {
      venueId: show.venue_id,
      name: show.venue_name,
      address: show.venue_address ?? '',
      shows: [show],
    });
  }
  return [...groups.values()];
}
