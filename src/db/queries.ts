import type { DateRange } from '@/lib/dates';

import type { Database } from './schema';

export type EntryType = 'opening' | 'order' | 'payment';

export type Customer = {
  id: number;
  name: string;
  phone: string | null;
  address: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type Entry = {
  id: number;
  customer_id: number;
  type: EntryType;
  /** YYYY-MM-DD */
  date: string;
  description: string | null;
  quantity: number | null;
  /** Cents. Null on an order means "not priced yet". */
  amount: number | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type CustomerTotals = {
  /** Negative when they had paid in advance. */
  opening: number;
  billed: number;
  paid: number;
  balance: number;
  unpriced: number;
};

export type CustomerWithTotals = Customer & CustomerTotals;

export type CustomerInput = Pick<Customer, 'name' | 'phone' | 'address'>;
export type EntryInput = Pick<Entry, 'type' | 'date' | 'description' | 'quantity' | 'amount'>;

const SELECT_WITH_TOTALS = `
  SELECT c.*,
    COALESCE(SUM(CASE WHEN e.type = 'opening' THEN e.amount END), 0) AS opening,
    COALESCE(SUM(CASE WHEN e.type = 'order' THEN e.amount END), 0) AS billed,
    COALESCE(SUM(CASE WHEN e.type = 'payment' THEN e.amount END), 0) AS paid,
    COALESCE(SUM(CASE WHEN e.type = 'payment' THEN -e.amount ELSE e.amount END), 0) AS balance,
    COUNT(CASE WHEN e.type = 'order' AND e.amount IS NULL THEN 1 END) AS unpriced
  FROM customers c
  LEFT JOIN entries e ON e.customer_id = c.id AND e.deleted_at IS NULL`;

export function listCustomers(db: Database, { deleted = false } = {}) {
  return db.getAllAsync<CustomerWithTotals>(
    `${SELECT_WITH_TOTALS}
     WHERE c.deleted_at IS ${deleted ? 'NOT NULL' : 'NULL'}
     GROUP BY c.id ORDER BY c.name COLLATE NOCASE, c.id`,
    []
  );
}

export function getCustomer(db: Database, id: number) {
  return db.getFirstAsync<CustomerWithTotals>(
    `${SELECT_WITH_TOTALS} WHERE c.id = ? GROUP BY c.id`,
    [id]
  );
}

export type ReportFigures = {
  /** Opening balances and everything before the range. Negative when paid in advance. */
  forward: number;
  orders: number;
  billed: number;
  paid: number;
  unpriced: number;
  owed: number;
  advance: number;
};

/**
 * Orders and payments dated inside the range. Owed and advance are the balances at its end, so
 * they include earlier entries: owed - advance = forward + billed - paid. One customer's advance
 * does not reduce what another owes. Leaves out deleted customers. A null customer means all of them.
 */
export async function reportFigures(
  db: Database,
  { from, to }: DateRange,
  customerId: number | null
) {
  const row = await db.getFirstAsync<ReportFigures>(
    `SELECT
       COALESCE(SUM(forward), 0) AS forward,
       COALESCE(SUM(orders), 0) AS orders,
       COALESCE(SUM(billed), 0) AS billed,
       COALESCE(SUM(paid), 0) AS paid,
       COALESCE(SUM(unpriced), 0) AS unpriced,
       COALESCE(SUM(MAX(balance, 0)), 0) AS owed,
       COALESCE(SUM(MAX(-balance, 0)), 0) AS advance
     FROM (
       SELECT
         COALESCE(SUM(CASE
           WHEN e.type = 'payment' AND e.date < ?1 THEN -e.amount
           WHEN e.type = 'opening' OR e.date < ?1 THEN e.amount
         END), 0) AS forward,
         COUNT(CASE WHEN e.type = 'order' AND e.date >= ?1 THEN 1 END) AS orders,
         COALESCE(SUM(CASE WHEN e.type = 'order' AND e.date >= ?1 THEN e.amount END), 0) AS billed,
         COALESCE(SUM(CASE WHEN e.type = 'payment' AND e.date >= ?1 THEN e.amount END), 0) AS paid,
         COUNT(CASE WHEN e.type = 'order' AND e.date >= ?1 AND e.amount IS NULL THEN 1 END)
           AS unpriced,
         COALESCE(SUM(CASE WHEN e.type = 'payment' THEN -e.amount ELSE e.amount END), 0) AS balance
       FROM entries e
       JOIN customers c ON c.id = e.customer_id AND c.deleted_at IS NULL
       WHERE e.deleted_at IS NULL AND e.date <= ?2 AND (?3 IS NULL OR c.id = ?3)
       GROUP BY c.id
     )`,
    [from ?? '0000-00-00', to ?? '9999-99-99', customerId]
  );
  return row ?? { forward: 0, orders: 0, billed: 0, paid: 0, unpriced: 0, owed: 0, advance: 0 };
}

export async function saveCustomer(db: Database, id: number | null, input: CustomerInput) {
  const values = [input.name, input.phone, input.address];
  if (id === null) {
    const result = await db.runAsync(
      'INSERT INTO customers (name, phone, address) VALUES (?, ?, ?)',
      values
    );
    return result.lastInsertRowId;
  }
  await db.runAsync(
    `UPDATE customers SET name = ?, phone = ?, address = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [...values, id]
  );
  return id;
}

export async function setCustomerDeleted(db: Database, id: number, deleted: boolean) {
  await db.runAsync(
    `UPDATE customers SET deleted_at = ${deleted ? 'CURRENT_TIMESTAMP' : 'NULL'},
     updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
    [id]
  );
}

export function listEntries(db: Database, customerId: number) {
  return db.getAllAsync<Entry>(
    'SELECT * FROM entries WHERE customer_id = ? AND deleted_at IS NULL ORDER BY date, id',
    [customerId]
  );
}

export function getEntry(db: Database, id: number) {
  return db.getFirstAsync<Entry>('SELECT * FROM entries WHERE id = ?', [id]);
}

export async function saveEntry(
  db: Database,
  id: number | null,
  customerId: number,
  input: EntryInput
) {
  const values = [input.type, input.date, input.description, input.quantity, input.amount];
  if (id === null) {
    const result = await db.runAsync(
      `INSERT INTO entries (type, date, description, quantity, amount, customer_id)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [...values, customerId]
    );
    return result.lastInsertRowId;
  }
  await db.runAsync(
    `UPDATE entries SET type = ?, date = ?, description = ?, quantity = ?, amount = ?,
     updated_at = CURRENT_TIMESTAMP WHERE id = ? AND customer_id = ?`,
    [...values, id, customerId]
  );
  return id;
}

export async function setEntryDeleted(db: Database, id: number, deleted: boolean) {
  await db.runAsync(
    `UPDATE entries SET deleted_at = ${deleted ? 'CURRENT_TIMESTAMP' : 'NULL'},
     updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
    [id]
  );
}

export async function readSettings(db: Database) {
  const rows = await db.getAllAsync<{ key: string; value: string }>(
    'SELECT key, value FROM settings',
    []
  );
  return Object.fromEntries(rows.map((row) => [row.key, row.value])) as Record<string, string>;
}

export async function writeSetting(db: Database, key: string, value: string) {
  await db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value',
    [key, value]
  );
}

/** Oldest live entry's save time. Used to decide when to ask for a first backup. */
export async function firstEntryCreatedAt(db: Database) {
  const row = await db.getFirstAsync<{ at: string | null }>(
    'SELECT MIN(created_at) AS at FROM entries',
    []
  );
  return row?.at ?? null;
}
