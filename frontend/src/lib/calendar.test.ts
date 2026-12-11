import { describe, expect, it } from 'vitest';
import { buildIcs } from './calendar';

describe('buildIcs', () => {
  const ics = buildIcs({
    title: 'Neon, Live; Nights',
    start: '2026-12-18T19:00:00Z',
    end: '2026-12-18T21:00:00Z',
    location: 'Skyline, Arena',
    description: 'Line one\nLine two',
    uid: 'booking-1@eventflow',
    stamp: '2026-12-11T10:00:00Z',
  });

  it('produces a valid calendar envelope', () => {
    expect(ics.startsWith('BEGIN:VCALENDAR')).toBe(true);
    expect(ics).toContain('VERSION:2.0');
    expect(ics).toContain('BEGIN:VEVENT');
    expect(ics.trimEnd().endsWith('END:VCALENDAR')).toBe(true);
  });

  it('writes UTC timestamps and identity', () => {
    expect(ics).toContain('DTSTART:20261218T190000Z');
    expect(ics).toContain('DTEND:20261218T210000Z');
    expect(ics).toContain('DTSTAMP:20261211T100000Z');
    expect(ics).toContain('UID:booking-1@eventflow');
  });

  it('escapes commas, semicolons and newlines', () => {
    expect(ics).toContain('SUMMARY:Neon\\, Live\\; Nights');
    expect(ics).toContain('LOCATION:Skyline\\, Arena');
    expect(ics).toContain('DESCRIPTION:Line one\\nLine two');
  });
});
