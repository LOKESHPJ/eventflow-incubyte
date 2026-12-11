import type { Booking } from '../api';

const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export const money = (value: number) => currency.format(value);

export const formatDateTime = (value: string) =>
  new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

export const dateParts = (value: string) => {
  const date = new Date(value);
  return {
    day: date.toLocaleDateString('en-IN', { day: '2-digit' }),
    month: date.toLocaleDateString('en-IN', { month: 'short' }).toUpperCase(),
    year: String(date.getFullYear()),
  };
};

export const toDatetimeLocal = (iso: string) => {
  const date = new Date(iso);
  const pad = (part: number) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export const defaultStart = () => {
  const date = new Date();
  date.setDate(date.getDate() + 7);
  date.setHours(19, 0, 0, 0);
  return toDatetimeLocal(date.toISOString());
};

export const hasStarted = (startsAt: string) => new Date(startsAt).getTime() <= Date.now();

export const isCancelable = (booking: Booking) =>
  booking.status === 'confirmed' &&
  !!booking.event_starts_at &&
  new Date(booking.event_starts_at).getTime() > Date.now();
