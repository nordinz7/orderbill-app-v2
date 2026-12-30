import type { Entry } from '@/db/queries';

import type { DateRange } from './dates';

export type LedgerItem =
  | { kind: 'forward'; key: string; balance: number; unpriced: number }
  | { kind: 'entry'; key: string; entry: Entry }
  | { kind: 'balance'; key: string; balance: number; unpriced: number };

export type Ledger = {
  items: LedgerItem[];
  /** Balance and orders not priced up to the end of the range, including earlier entries. */
  balance: number;
  unpriced: number;
};

/** What the entry adds to the money owed. Payments are stored positive. */
export function signedAmount(entry: Pick<Entry, 'type' | 'amount'>): number {
  const amount = entry.amount ?? 0;
  return entry.type === 'payment' ? -amount : amount;
}

export const isUnpriced = (entry: Pick<Entry, 'type' | 'amount'>) =>
  entry.type === 'order' && entry.amount === null;

/** Null when nothing was paid yet. Expects entries sorted by date. */
export const lastPaymentDate = (entries: Pick<Entry, 'type' | 'date'>[]) =>
  entries.findLast((entry) => entry.type === 'payment')?.date ?? null;

/** Moves the start back to the payment before it, or to the first entry. Null when nothing is earlier. */
export function extendBack(entries: Entry[], { from, to }: DateRange): DateRange | null {
  const earlier = from ? entries.filter((entry) => entry.date < from) : [];
  return earlier.length > 0 ? { from: lastPaymentDate(earlier), to } : null;
}

/** Expects entries sorted by date, then id. */
export function buildLedger(entries: Entry[], range: DateRange): Ledger {
  const { from, to } = range;
  const before = from ? entries.filter((entry) => entry.date < from) : [];
  const inside = entries.filter(
    (entry) => (!from || entry.date >= from) && (!to || entry.date <= to)
  );

  let balance = before.reduce((sum, entry) => sum + signedAmount(entry), 0);
  let unpriced = before.filter(isUnpriced).length;
  const items: LedgerItem[] = [];

  if (before.length > 0) items.push({ kind: 'forward', key: 'forward', balance, unpriced });

  inside.forEach((entry, index) => {
    items.push({ kind: 'entry', key: `entry-${entry.id}`, entry });
    balance += signedAmount(entry);
    if (isUnpriced(entry)) unpriced += 1;
    if (entry.type === 'payment') {
      const next = inside[index + 1];
      // The total below the table already shows the balance after the very last entry.
      if (next && next.type !== 'payment') {
        items.push({ kind: 'balance', key: `balance-${entry.id}`, balance, unpriced });
      }
    }
  });

  return { items, balance, unpriced };
}

/** Money owed and advances kept apart, with the customers who owe most first. */
export function summarizeBalances<T extends { balance: number }>(customers: T[]) {
  const owing = customers
    .filter((customer) => customer.balance > 0)
    .sort((a, b) => b.balance - a.balance);
  return {
    owing,
    owed: owing.reduce((sum, customer) => sum + customer.balance, 0),
    advance: customers.reduce((sum, customer) => sum + Math.max(0, -customer.balance), 0),
  };
}

export function paginate<T>(items: T[], size: number): T[][] {
  const pages: T[][] = [];
  for (let start = 0; start < items.length; start += size) {
    pages.push(items.slice(start, start + size));
  }
  return pages;
}

const DAY = 24 * 60 * 60 * 1000;

/** True a week after the last backup or, if there was none, a week after the first entry. */
export function isBackupDue(lastBackup: string | null, firstEntry: string | null, now: Date) {
  if (!firstEntry) return false;
  // SQLite's CURRENT_TIMESTAMP is UTC, written without a zone.
  const since = lastBackup ?? `${firstEntry.replace(' ', 'T')}Z`;
  return now.getTime() - Date.parse(since) >= 7 * DAY;
}
