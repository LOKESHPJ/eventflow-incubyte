import { describe, expect, it } from 'vitest';
import { matchesDateFilter } from './discovery';

const now = new Date('2026-12-11T10:00:00'); // Friday

describe('matchesDateFilter', () => {
  it('keeps everything for the all filter', () => {
    expect(matchesDateFilter('2027-06-01T19:00:00', 'all', now)).toBe(true);
  });

  it('matches today and tomorrow by local calendar day', () => {
    expect(matchesDateFilter('2026-12-11T19:30:00', 'today', now)).toBe(true);
    expect(matchesDateFilter('2026-12-12T19:30:00', 'today', now)).toBe(false);
    expect(matchesDateFilter('2026-12-12T09:00:00', 'tomorrow', now)).toBe(true);
    expect(matchesDateFilter('2026-12-13T09:00:00', 'tomorrow', now)).toBe(false);
  });

  it('matches this weekend only inside the next seven days', () => {
    expect(matchesDateFilter('2026-12-12T19:00:00', 'weekend', now)).toBe(true);
    expect(matchesDateFilter('2026-12-13T19:00:00', 'weekend', now)).toBe(true);
    expect(matchesDateFilter('2026-12-16T19:00:00', 'weekend', now)).toBe(false);
    expect(matchesDateFilter('2026-12-19T19:00:00', 'weekend', now)).toBe(false);
  });

  it('matches the current calendar month', () => {
    expect(matchesDateFilter('2026-12-31T23:00:00', 'month', now)).toBe(true);
    expect(matchesDateFilter('2026-11-30T23:00:00', 'month', now)).toBe(false);
    expect(matchesDateFilter('2027-01-01T00:30:00', 'month', now)).toBe(false);
  });
});
