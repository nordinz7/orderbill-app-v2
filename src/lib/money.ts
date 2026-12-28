/** "1,250.5" -> 125050. Returns null when the text is not an amount. */
export function parseAmount(text: string, { allowNegative = false } = {}): number | null {
  const clean = text.replace(/[,\s]/g, '');
  const match = /^(-?)(\d*)(?:\.(\d{0,2}))?$/.exec(clean);
  if (!match || (!match[2] && !match[3])) return null;
  if (match[1] && !allowNegative) return null;
  const cents = Number(match[2] || '0') * 100 + Number((match[3] ?? '').padEnd(2, '0'));
  if (!Number.isSafeInteger(cents)) return null;
  return match[1] && cents !== 0 ? -cents : cents;
}

export function parseQuantity(text: string): number | null {
  const clean = text.replace(/[,\s]/g, '');
  if (!/^(\d+\.?\d*|\.\d+)$/.test(clean)) return null;
  const value = Number(clean);
  return Number.isFinite(value) && value > 0 ? value : null;
}

/** 125050 -> "1,250.50" */
export function formatAmount(cents: number): string {
  const absolute = Math.abs(cents);
  const whole = String(Math.floor(absolute / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${cents < 0 ? '-' : ''}${whole}.${String(absolute % 100).padStart(2, '0')}`;
}

export function formatMoney(cents: number, currency: string): string {
  const amount = formatAmount(Math.abs(cents));
  return `${cents < 0 ? '-' : ''}${currency ? `${currency} ` : ''}${amount}`;
}

/** For putting a saved amount back into a text field. */
export function amountToInput(cents: number | null): string {
  if (cents === null) return '';
  return formatAmount(cents).replace(/,/g, '').replace(/\.00$/, '');
}
