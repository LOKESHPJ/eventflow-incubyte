import { describe, expect, it } from 'vitest';
import type { EventItem } from '../api';
import { availabilityLabel, countdownLabel, daysUntil, sortEvents } from './eventView';

const event = (id: number, price: number, startsAt: string, seats = 20): EventItem => ({
  id,
  event_code: `EVT-${id}`,
  name: `Event ${id}`,
  venue: 'Hall',
  category: 'Music',
  starts_at: startsAt,
  ticket_price: price,
  seats_available: seats,
});

const now = new Date('2026-12-01T12:00:00Z');

describe('sortEvents', () => {
  const events = [
    event(1, 500, '2026-12-20T12:00:00Z'),
    event(2, 1500, '2026-12-10T12:00:00Z'),
    event(3, 900, '2027-01-10T12:00:00Z'),
  ];

  it('sorts soonest first by default', () => {
    expect(sortEvents(events, 'soonest').map((item) => item.id)).toEqual([2, 1, 3]);
  });

  it('sorts by price in both directions', () => {
    expect(sortEvents(events, 'price-low').map((item) => item.id)).toEqual([1, 3, 2]);
    expect(sortEvents(events, 'price-high').map((item) => item.id)).toEqual([2, 3, 1]);
  });

  it('does not mutate the input array', () => {
    const original = events.map((item) => item.id);
    sortEvents(events, 'price-high');
    expect(events.map((item) => item.id)).toEqual(original);
  });
});

describe('countdown helpers', () => {
  it('counts whole days until an event', () => {
    expect(daysUntil('2026-12-11T12:00:00Z', now)).toBe(10);
  });

  it('uses human labels for near and far dates', () => {
    expect(countdownLabel('2026-12-01T12:00:00Z', now)).toBe('Today');
    expect(countdownLabel('2026-12-02T12:00:00Z', now)).toBe('Tomorrow');
    expect(countdownLabel('2026-12-11T12:00:00Z', now)).toBe('In 10 days');
    expect(countdownLabel('2026-12-31T12:00:00Z', now)).toBe('In 4 weeks');
  });
});

describe('availabilityLabel', () => {
  it('distinguishes sold out, scarce and comfortable stock', () => {
    expect(availabilityLabel(0)).toBe('Sold out');
    expect(availabilityLabel(8)).toBe('Selling fast');
    expect(availabilityLabel(30)).toBe('30 seats left');
  });
});
