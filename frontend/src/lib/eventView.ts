import type { EventItem } from '../api';

export type SortKey = 'soonest' | 'price-low' | 'price-high';

export function sortEvents(events: EventItem[], key: SortKey): EventItem[] {
  const copy = [...events];
  if (key === 'price-low') return copy.sort((a, b) => a.ticket_price - b.ticket_price);
  if (key === 'price-high') return copy.sort((a, b) => b.ticket_price - a.ticket_price);
  return copy.sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());
}

export function daysUntil(iso: string, now = new Date()): number {
  return Math.ceil((new Date(iso).getTime() - now.getTime()) / 86_400_000);
}

export function countdownLabel(iso: string, now = new Date()): string {
  const days = daysUntil(iso, now);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days < 14) return `In ${days} days`;
  return `In ${Math.round(days / 7)} weeks`;
}

export function availabilityLabel(seats: number): string {
  if (seats === 0) return 'Sold out';
  if (seats <= 10) return 'Selling fast';
  return `${seats} seats left`;
}
