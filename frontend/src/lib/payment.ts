export type CardInput = {
  number: string;
  name: string;
  expiry: string;
  cvv: string;
};

export function formatCardNumber(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(.{4})/g, '$1 ').trim();
}

export function formatExpiry(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

export function luhnValid(value: string): boolean {
  const digits = value.replace(/\D/g, '');
  if (digits.length !== 16) return false;
  let sum = 0;
  for (let index = 0; index < digits.length; index += 1) {
    let digit = Number(digits[digits.length - 1 - index]);
    if (index % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return sum % 10 === 0;
}

export function cardLast4(value: string): string {
  return value.replace(/\D/g, '').slice(-4);
}

export function isDeclineCard(value: string): boolean {
  return value.replace(/\D/g, '') === '4000000000000002';
}

export function validateCard(card: CardInput): string | null {
  if (!card.name.trim() || card.name.trim().length < 2) return 'Enter the name on the card.';
  if (!luhnValid(card.number)) return 'Enter a valid 16-digit card number.';
  const match = card.expiry.match(/^(\d{2})\/(\d{2})$/);
  if (!match) return 'Enter expiry as MM/YY.';
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return 'Enter a valid expiry month.';
  const now = new Date();
  if (year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1)) {
    return 'This card has expired.';
  }
  if (!/^\d{3,4}$/.test(card.cvv)) return 'Enter a valid CVV.';
  return null;
}
