import { COUNTRIES, COUNTRY_CODES, type CountryCode } from './countries';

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

export type PhoneParts = {
  /** Digits such as "60". Empty when the number holds its own unlisted prefix. */
  prefix: string;
  number: string;
};

/** One entry per prefix, since Canada and the United States share theirs. */
export const PHONE_PREFIXES = [...new Set(COUNTRY_CODES.map((code) => COUNTRIES[code].prefix))].map(
  (prefix) => ({
    prefix: prefix as string,
    countries: COUNTRY_CODES.filter((code) => COUNTRIES[code].prefix === prefix),
  })
);

function splitInternational(phone: string): PhoneParts | null {
  const digits = digitsOf(phone);
  const known = PHONE_PREFIXES.filter(({ prefix }) => digits.startsWith(prefix)).sort(
    (a, b) => b.prefix.length - a.prefix.length
  )[0];
  return known ? { prefix: known.prefix, number: digits.slice(known.prefix.length) } : null;
}

/** For showing a saved phone as a prefix and a number. */
export function splitPhone(phone: string, country: CountryCode): PhoneParts {
  const international = phone.trim().startsWith('+') ? phone : normalizePhone(phone, country);
  if (!international) return { prefix: COUNTRIES[country].prefix, number: phone.trim() };
  return splitInternational(international) ?? { prefix: '', number: phone.trim() };
}

/** The reverse of splitPhone. Text that is not a single number is kept as it was typed. */
export function joinPhone({ prefix, number }: PhoneParts): string {
  const country = PHONE_PREFIXES.find((item) => item.prefix === prefix)?.countries[0];
  if (!country) return number.trim();
  if (normalizePhone(number, country)) return formatPhone(number, country);
  const digits = digitsOf(number);
  const plain = /^[\d\s().-]+$/.test(number) && prefix.length + digits.length <= MAX_DIGITS;
  if (!plain || !digits) return number.trim();
  const { trunk } = COUNTRIES[country];
  const national = trunk && digits.startsWith(trunk) ? digits.slice(trunk.length) : digits;
  return `+${prefix} ${national}`;
}

/** "012-345 6789" -> "+60 123456789". Text that is not one full number is kept as it is. */
export function formatPhone(text: string, country: CountryCode): string {
  const normalized = normalizePhone(text, country);
  if (!normalized) return text.trim();
  const parts = splitInternational(normalized);
  return parts ? `+${parts.prefix} ${parts.number}` : normalized;
}

/** Finds "+60 123456789" when searching for either "0123" or "6012". */
export function phoneMatches(phone: string, query: string): boolean {
  const digits = digitsOf(query);
  if (!digits) return false;
  const local = digits.replace(/^0+/, '');
  return digitsOf(phone).includes(digits) || (local !== '' && digitsOf(phone).includes(local));
}
