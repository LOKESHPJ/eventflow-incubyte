import { describe, expect, it } from 'vitest';
import type { Booking } from '../api';
import { hasStarted, isCancelable, money } from './format';

function booking(overrides: Partial<Booking> = {}): Booking {
  return {
    id: 1,
    event_id: 1,
    event_name: 'Test Event',
    event_starts_at: '2999-01-01T00:00:00Z',
    tickets: 1,
    total_price: 100,
    booked_at: '2026-01-01T00:00:00Z',
    status: 'confirmed',
    ...overrides,
  };
}

describe('format helpers', () => {
  it('formats prices in INR', () => {
    expect(money(1499)).toContain('1,499');
  });

  it('detects events that have already started', () => {
    expect(hasStarted('2020-01-01T00:00:00Z')).toBe(true);
    expect(hasStarted('2999-01-01T00:00:00Z')).toBe(false);
  });

  it('allows cancelling only confirmed bookings before the event starts', () => {
    expect(isCancelable(booking())).toBe(true);
    expect(isCancelable(booking({ status: 'cancelled' }))).toBe(false);
    expect(isCancelable(booking({ event_starts_at: '2020-01-01T00:00:00Z' }))).toBe(false);
    expect(isCancelable(booking({ event_starts_at: null }))).toBe(false);
  });
});
