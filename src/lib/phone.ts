import { COUNTRIES, type CountryCode } from './countries';

const MAX_DIGITS = 15;

export const digitsOf = (text: string) => text.replace(/\D/g, '');

/** "012-345 6789" in Malaysia -> "+60123456789". Null when it is not one full phone number. */
export function normalizePhone(text: string, country: CountryCode): string | null {
  const { prefix, trunk, minDigits } = COUNTRIES[country];
  let digits = digitsOf(text);
  let international = text.trim().startsWith('+');
  if (!international && digits.startsWith('00')) {
    digits = digits.slice(2);
    international = true;
  }
  const hasPrefix = digits.startsWith(prefix) && digits.length >= prefix.length + minDigits;

  if (international && !digits.startsWith(prefix)) {
    return digits.length >= 8 && digits.length <= MAX_DIGITS ? `+${digits}` : null;
  }
  let national = international || hasPrefix ? digits.slice(prefix.length) : digits;
  if (trunk && national.startsWith(trunk)) national = national.slice(trunk.length);
  const valid = national.length >= minDigits && prefix.length + national.length <= MAX_DIGITS;
  return valid ? `+${prefix}${national}` : null;
}

/** Adds the country's prefix to a local number. Anything else is kept as it was typed. */
export function formatPhone(text: string, country: CountryCode): string {
  const { prefix } = COUNTRIES[country];
  const normalized = normalizePhone(text, country);
  if (!normalized?.startsWith(`+${prefix}`)) return text.trim();
  return `+${prefix} ${normalized.slice(prefix.length + 1)}`;
}

/** Finds "+60 123456789" when searching for either "0123" or "6012". */
export function phoneMatches(phone: string, query: string): boolean {
  const digits = digitsOf(query);
  if (!digits) return false;
  const local = digits.replace(/^0+/, '');
  return digitsOf(phone).includes(digits) || (local !== '' && digitsOf(phone).includes(local));
}
