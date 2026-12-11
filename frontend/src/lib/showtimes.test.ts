import { describe, expect, it } from 'vitest';
import type { Show } from '../api';
import { dateKey, filterShows, groupShowsByVenue, showTime } from './showtimes';

const show = (overrides: Partial<Show>): Show => ({
  id: 1,
  event_id: 1,
  venue_id: 1,
  venue_name: 'Grand Hall',
  venue_address: '12 Aurora Lane',
  starts_at: new Date(2027, 2, 20, 18, 35).toISOString(),
  booking_mode: 'reserved',
  capacity: 144,
  status: 'scheduled',
  available_seats: 144,
  min_price_cents: 150000,
  max_price_cents: 350000,
  ...overrides,
});

describe('dateKey and showTime', () => {
  it('uses the local calendar date and a 12-hour label', () => {
    const iso = new Date(2027, 2, 20, 18, 35).toISOString();
    expect(dateKey(iso)).toBe('2027-03-20');
    expect(showTime(iso)).toBe('06:35 PM');
  });
});

describe('filterShows', () => {
  const early = show({ id: 1, starts_at: new Date(2027, 2, 20, 18, 35).toISOString(), min_price_cents: 150000 });
  const late = show({ id: 2, starts_at: new Date(2027, 2, 20, 22, 10).toISOString(), min_price_cents: 350000 });
  const nextDay = show({ id: 3, starts_at: new Date(2027, 2, 21, 18, 35).toISOString(), min_price_cents: 250000 });

  it('keeps only the selected date', () => {
    expect(filterShows([early, late, nextDay], { date: '2027-03-20', price: 'all', time: 'all', sort: 'soonest' }).map((item) => item.id)).toEqual([1, 2]);
  });

  it('filters by price band and preferred time', () => {
    expect(filterShows([early, late], { date: '2027-03-20', price: 'high', time: 'all', sort: 'soonest' }).map((item) => item.id)).toEqual([2]);
    expect(filterShows([early, late], { date: '2027-03-20', price: 'all', time: 'night', sort: 'soonest' }).map((item) => item.id)).toEqual([2]);
  });

  it('sorts by soonest or price', () => {
    expect(filterShows([late, early], { date: '2027-03-20', price: 'all', time: 'all', sort: 'soonest' }).map((item) => item.id)).toEqual([1, 2]);
    expect(filterShows([early, late], { date: '2027-03-20', price: 'all', time: 'all', sort: 'price' }).map((item) => item.id)).toEqual([1, 2]);
  });
});

describe('groupShowsByVenue', () => {
  it('groups showtimes under their venue', () => {
    const groups = groupShowsByVenue([
      show({ id: 1 }),
      show({ id: 2, starts_at: new Date(2027, 2, 20, 22, 10).toISOString() }),
      show({ id: 3, venue_id: 2, venue_name: 'Studio', venue_address: '9 Side Street' }),
    ]);
    expect(groups).toHaveLength(2);
    expect(groups[0].shows).toHaveLength(2);
    expect(groups[0].name).toBe('Grand Hall');
    expect(groups[1].name).toBe('Studio');
  });
});
