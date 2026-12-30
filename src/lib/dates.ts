/** Dates are plain YYYY-MM-DD strings in the phone's own time zone, never UTC timestamps. */
export type DateRange = { from: string | null; to: string | null };

export const ALL_DATES: DateRange = { from: null, to: null };

export function toDateString(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function fromDateString(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export const today = () => toDateString(new Date());

export const since = (from: string): DateRange => ({ from, to: null });

/** offset 0 is this month, -1 is last month. */
export function monthRange(offset: number, now = new Date()): DateRange {
  const year = now.getFullYear();
  const month = now.getMonth() + offset;
  return {
    from: toDateString(new Date(year, month, 1)),
    to: toDateString(new Date(year, month + 1, 0)),
  };
}

export function yearRange(now = new Date()): DateRange {
  const year = now.getFullYear();
  return { from: `${year}-01-01`, to: `${year}-12-31` };
}

/** "28 Nov" this year and "28 Nov ’25" in any other year. `withYear` always gives "28 Nov 2025". */
export function formatDate(
  value: string,
  months: readonly string[],
  withYear = false,
  now = new Date()
): string {
  const [year, month, day] = value.split('-').map(Number);
  const text = `${day} ${months[month - 1]}`;
  if (withYear) return `${text} ${year}`;
  return year === now.getFullYear() ? text : `${text} ’${String(year % 100).padStart(2, '0')}`;
}
