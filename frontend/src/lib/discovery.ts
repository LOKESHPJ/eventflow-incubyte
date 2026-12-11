export type DateFilter = 'all' | 'today' | 'tomorrow' | 'weekend' | 'month';

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

export function matchesDateFilter(iso: string, filter: DateFilter, now = new Date()): boolean {
  if (filter === 'all') return true;

  const event = new Date(iso);
  if (Number.isNaN(event.getTime())) return false;

  const today = startOfDay(now);
  const eventDay = startOfDay(event);

  if (filter === 'today') return eventDay.getTime() === today.getTime();

  if (filter === 'tomorrow') {
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return eventDay.getTime() === tomorrow.getTime();
  }

  if (filter === 'weekend') {
    const day = eventDay.getDay();
    const diff = Math.round((eventDay.getTime() - today.getTime()) / 86_400_000);
    return (day === 0 || day === 6) && diff >= 0 && diff < 7;
  }

  return event.getFullYear() === now.getFullYear() && event.getMonth() === now.getMonth();
}
