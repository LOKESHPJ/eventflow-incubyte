import type { Seat } from '../api';

export function toggleSeatId(ids: number[], id: number, max: number): number[] {
  if (ids.includes(id)) return ids.filter((value) => value !== id);
  if (ids.length >= max) return ids;
  return [...ids, id];
}

export function selectedTotalCents(ids: number[], seats: Seat[]): number {
  const selected = new Set(ids);
  return seats.reduce((total, seat) => (selected.has(seat.id) ? total + seat.price_cents : total), 0);
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
