import { describe, expect, it } from 'vitest';
import type { Seat } from '../api';
import { formatCountdown, selectedTotalCents, toggleSeatId } from './seats';

const seat = (id: number, price: number): Seat => ({
  id,
  show_seat_id: id,
  section_id: 1,
  section_name: 'VIP',
  section_code: 'VIP',
  tier: 'VIP',
  row_label: 'A',
  seat_number: id,
  x: 0,
  y: 0,
  kind: 'seat',
  view_score: 1,
  price_cents: price,
  status: 'available',
  seat_label: `VIP-A${id}`,
});

describe('toggleSeatId', () => {
  it('adds and removes seats immutably', () => {
    const ids = [1, 2];
    expect(toggleSeatId(ids, 3, 8)).toEqual([1, 2, 3]);
    expect(toggleSeatId(ids, 1, 8)).toEqual([2]);
    expect(ids).toEqual([1, 2]);
  });

  it('respects the maximum selection', () => {
    expect(toggleSeatId([1, 2], 3, 2)).toEqual([1, 2]);
  });
});

describe('selectedTotalCents', () => {
  it('sums only selected seats', () => {
    const seats = [seat(1, 350000), seat(2, 250000)];
    expect(selectedTotalCents([1, 2], seats)).toBe(600000);
    expect(selectedTotalCents([2], seats)).toBe(250000);
  });
});

describe('formatCountdown', () => {
  it('formats remaining seconds as m:ss', () => {
    expect(formatCountdown(0)).toBe('0:00');
    expect(formatCountdown(65)).toBe('1:05');
    expect(formatCountdown(600)).toBe('10:00');
  });
});
