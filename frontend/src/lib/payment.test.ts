import { describe, expect, it } from 'vitest';
import { cardLast4, formatCardNumber, formatExpiry, isDeclineCard, luhnValid, validateCard } from './payment';

describe('card formatting', () => {
  it('groups card digits in fours', () => {
    expect(formatCardNumber('4242424242424242')).toBe('4242 4242 4242 4242');
    expect(formatCardNumber('4242-4242')).toBe('4242 4242');
  });

  it('formats expiry as MM/YY', () => {
    expect(formatExpiry('1229')).toBe('12/29');
    expect(formatExpiry('1')).toBe('1');
  });

  it('extracts the last four digits', () => {
    expect(cardLast4('4242 4242 4242 4242')).toBe('4242');
  });
});

describe('card validation', () => {
  it('accepts the success test card', () => {
    expect(luhnValid('4242 4242 4242 4242')).toBe(true);
    expect(validateCard({ number: '4242 4242 4242 4242', name: 'Demo User', expiry: '12/29', cvv: '123' })).toBeNull();
  });

  it('rejects bad numbers and expired cards', () => {
    expect(luhnValid('1234 5678 9012 3456')).toBe(false);
    expect(validateCard({ number: '1234 5678 9012 3456', name: 'Demo', expiry: '12/29', cvv: '123' })).toContain('16-digit');
    expect(validateCard({ number: '4242 4242 4242 4242', name: 'Demo', expiry: '01/20', cvv: '123' })).toContain('expired');
  });

  it('flags the decline test card', () => {
    expect(isDeclineCard('4000 0000 0000 0002')).toBe(true);
    expect(isDeclineCard('4242 4242 4242 4242')).toBe(false);
  });
});
