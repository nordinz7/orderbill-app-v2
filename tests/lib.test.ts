import { expect, test } from 'bun:test';

import type { Entry } from '../src/db/queries';
import { months } from '../src/i18n/strings';
import { formatDate, monthRange, since } from '../src/lib/dates';
import {
  buildLedger, extendBack, isBackupDue, lastPaymentDate, paginate, summarizeBalances,
} from '../src/lib/ledger';
import { amountToInput, formatMoney, parseAmount, parseQuantity } from '../src/lib/money';

const make = (id: number, type: Entry['type'], day: number, amount: number | null) =>
  ({ id, type, date: `2026-12-${String(day).padStart(2, '0')}`, amount }) as Entry;

const entries = [
  make(1, 'opening', 1, 10000),
  make(2, 'order', 3, 15000),
  make(3, 'payment', 5, 15000),
  make(4, 'payment', 5, 5000),
  make(5, 'order', 8, null),
  make(6, 'order', 10, 12000),
];
const shape = (from: string | null, to: string | null) =>
  buildLedger(entries, { from, to }).items.map((item) =>
    item.kind === 'entry' ? item.entry.id : `${item.kind} ${item.balance}/${item.unpriced}`
  );

test('one balance line after the last payment in a row', () => {
  expect(shape(null, null)).toEqual([1, 2, 3, 4, 'balance 5000/0', 5, 6]);
  expect(buildLedger(entries, { from: null, to: null })).toMatchObject({
    balance: 17000, unpriced: 1,
  });
});

test('a date range starts with the balance brought forward', () => {
  expect(shape('2026-12-09', null)).toEqual(['forward 5000/1', 6]);
  expect(buildLedger(entries, { from: '2026-12-09', to: null }).balance).toBe(17000);
  expect(shape(null, '2026-12-05')).toEqual([1, 2, 3, 4]);
});

test('amounts', () => {
  expect(parseAmount('1,250.5')).toBe(125050);
  expect(parseAmount('.5')).toBe(50);
  expect(parseAmount('0')).toBe(0);
  expect(parseAmount('19.99')).toBe(1999);
  for (const bad of ['', '.', 'abc', '1.234', '-5', '1.2.3']) expect(parseAmount(bad)).toBeNull();
  expect(parseAmount('-5', { allowNegative: true })).toBe(-500);
  expect(formatMoney(-125005, 'RM')).toBe('-RM 1,250.05');
  expect(amountToInput(125000)).toBe('1250');
});

test('quantities', () => {
  expect(parseQuantity('2.5')).toBe(2.5);
  for (const bad of ['', '0', '-1', 'x', '1e5']) expect(parseQuantity(bad)).toBeNull();
});

test('month ranges cross the year', () => {
  expect(monthRange(-1, new Date(2027, 0, 31))).toEqual({ from: '2026-12-01', to: '2026-12-31' });
  expect(monthRange(0, new Date(2028, 1, 10)).to).toBe('2028-02-29');
});

test('advances do not reduce the money owed', () => {
  const customers = [{ balance: 100 }, { balance: -40 }, { balance: 0 }, { balance: 300 }];
  expect(summarizeBalances(customers)).toEqual({
    owing: [{ balance: 300 }, { balance: 100 }], owed: 400, advance: 40,
  });
});

test('pages', () => expect(paginate([1, 2, 3], 2)).toEqual([[1, 2], [3]]));

test('backup reminder after a week', () => {
  const now = new Date('2026-12-28T00:00:00Z');
  expect(isBackupDue(null, null, now)).toBe(false);
  expect(isBackupDue(null, '2026-12-27 00:00:00', now)).toBe(false);
  expect(isBackupDue(null, '2026-12-21 00:00:00', now)).toBe(true);
  expect(isBackupDue('2026-12-27T00:00:00Z', '2026-01-01 00:00:00', now)).toBe(false);
});

test('dates show a short year only outside the current year', () => {
  const now = new Date(2026, 11, 28);
  expect(formatDate('2026-11-28', months.en, false, now)).toBe('28 Nov');
  expect(formatDate('2025-11-28', months.en, false, now)).toBe('28 Nov ’25');
  expect(formatDate('2027-01-02', months.en, false, now)).toBe('2 Jan ’27');
  expect(formatDate('2026-11-28', months.en, true, now)).toBe('28 Nov 2026');
});

test('an invoice since the last payment brings the earlier balance forward', () => {
  const rows = [
    make(1, 'order', 1, 10000), make(2, 'payment', 2, 4000),
    make(3, 'order', 3, 2000), make(4, 'payment', 5, 5000), make(5, 'order', 8, 1000),
  ];
  expect(lastPaymentDate(rows)).toBe('2026-12-05');
  const { items, balance } = buildLedger(rows, since('2026-12-05'));
  expect(items.map((item) => item.key)).toEqual(['forward', 'entry-4', 'balance-4', 'entry-5']);
  expect(items[0]).toMatchObject({ balance: 8000 });
  expect(balance).toBe(4000);
  expect(lastPaymentDate([rows[0]])).toBeNull();
});

test('an invoice extends back one payment at a time, then to the first entry', () => {
  const rows = [
    make(1, 'order', 1, 10000), make(2, 'payment', 2, 4000),
    make(3, 'order', 3, 2000), make(4, 'payment', 5, 5000), make(5, 'order', 8, 1000),
  ];
  const second = extendBack(rows, since('2026-12-05'));
  expect(second).toEqual(since('2026-12-02'));
  const all = extendBack(rows, second!);
  expect(all).toEqual({ from: null, to: null });
  expect(extendBack(rows, all!)).toBeNull();
  expect(extendBack(rows, since('2026-12-01'))).toBeNull();
});
