/**
 * Only countries whose money has two decimals or is written that way here, because amounts are
 * stored in hundredths. `trunk` is the leading digit dropped after the prefix, and `minDigits`
 * is the shortest full number without it.
 */
export const COUNTRIES = {
  MY: { en: 'Malaysia', ta: 'மலேசியா', currency: 'RM', prefix: '60', trunk: '0', minDigits: 8 },
  SG: { en: 'Singapore', ta: 'சிங்கப்பூர்', currency: 'S$', prefix: '65', trunk: '', minDigits: 8 },
  IN: { en: 'India', ta: 'இந்தியா', currency: '₹', prefix: '91', trunk: '0', minDigits: 10 },
  LK: { en: 'Sri Lanka', ta: 'இலங்கை', currency: 'Rs', prefix: '94', trunk: '0', minDigits: 9 },
  AE: { en: 'UAE', ta: 'ஐக்கிய அரபு அமீரகம்', currency: 'AED', prefix: '971', trunk: '0', minDigits: 8 },
  AU: { en: 'Australia', ta: 'ஆஸ்திரேலியா', currency: 'A$', prefix: '61', trunk: '0', minDigits: 9 },
  BD: { en: 'Bangladesh', ta: 'வங்காளதேசம்', currency: '৳', prefix: '880', trunk: '0', minDigits: 8 },
  BN: { en: 'Brunei', ta: 'புருணை', currency: 'B$', prefix: '673', trunk: '', minDigits: 7 },
  CA: { en: 'Canada', ta: 'கனடா', currency: 'C$', prefix: '1', trunk: '', minDigits: 10 },
  GB: { en: 'United Kingdom', ta: 'ஐக்கிய இராச்சியம்', currency: '£', prefix: '44', trunk: '0', minDigits: 9 },
  ID: { en: 'Indonesia', ta: 'இந்தோனேசியா', currency: 'Rp', prefix: '62', trunk: '0', minDigits: 8 },
  MM: { en: 'Myanmar', ta: 'மியான்மர்', currency: 'K', prefix: '95', trunk: '0', minDigits: 7 },
  NP: { en: 'Nepal', ta: 'நேபாளம்', currency: 'Rs', prefix: '977', trunk: '0', minDigits: 8 },
  NZ: { en: 'New Zealand', ta: 'நியூசிலாந்து', currency: 'NZ$', prefix: '64', trunk: '0', minDigits: 8 },
  PH: { en: 'Philippines', ta: 'பிலிப்பைன்ஸ்', currency: '₱', prefix: '63', trunk: '0', minDigits: 8 },
  PK: { en: 'Pakistan', ta: 'பாகிஸ்தான்', currency: 'Rs', prefix: '92', trunk: '0', minDigits: 9 },
  QA: { en: 'Qatar', ta: 'கத்தார்', currency: 'QAR', prefix: '974', trunk: '', minDigits: 8 },
  SA: { en: 'Saudi Arabia', ta: 'சவூதி அரேபியா', currency: 'SAR', prefix: '966', trunk: '0', minDigits: 9 },
  TH: { en: 'Thailand', ta: 'தாய்லாந்து', currency: '฿', prefix: '66', trunk: '0', minDigits: 8 },
  US: { en: 'United States', ta: 'அமெரிக்கா', currency: '$', prefix: '1', trunk: '', minDigits: 10 },
} as const;

export type CountryCode = keyof typeof COUNTRIES;

export const COUNTRY_CODES = Object.keys(COUNTRIES) as CountryCode[];
export const DEFAULT_COUNTRY: CountryCode = 'MY';

/** Falls back to the default when a restored backup holds a code this version does not know. */
export const toCountryCode = (value: string): CountryCode =>
  Object.hasOwn(COUNTRIES, value) ? (value as CountryCode) : DEFAULT_COUNTRY;
