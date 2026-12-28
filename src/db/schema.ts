/** The part of expo-sqlite's database that this app uses, so queries can be tested outside a phone. */
export type Param = string | number | null;

export interface Database {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params: Param[]): Promise<{ lastInsertRowId: number; changes: number }>;
  getFirstAsync<T>(sql: string, params: Param[]): Promise<T | null>;
  getAllAsync<T>(sql: string, params: Param[]): Promise<T[]>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
}

/** Not "orderbill.db": the older orderBill-app uses that name, and Expo Go can share files between projects. */
export const DATABASE_NAME = 'orderbill-v2.db';
export const SCHEMA_VERSION = 1;

const VERSION_1 = `
CREATE TABLE customers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  phone TEXT,
  address TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TEXT
);

CREATE TABLE entries (
  id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  type TEXT NOT NULL CHECK (type IN ('opening', 'order', 'payment')),
  date TEXT NOT NULL CHECK (date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  description TEXT,
  quantity REAL,
  amount INTEGER CHECK (amount IS NULL OR typeof(amount) = 'integer'),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TEXT,
  CHECK (type = 'order' OR amount IS NOT NULL),
  CHECK (type = 'opening' OR amount IS NULL OR amount >= 0),
  CHECK ((type = 'order' AND quantity IS NOT NULL AND quantity > 0)
      OR (type <> 'order' AND quantity IS NULL))
);

CREATE INDEX idx_entries_customer_date ON entries (customer_id, date, id);
CREATE UNIQUE INDEX idx_entries_one_opening ON entries (customer_id)
  WHERE type = 'opening' AND deleted_at IS NULL;

CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
) WITHOUT ROWID;
`;

export async function migrate(db: Database) {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []);
  const version = row?.user_version ?? 0;
  if (version > SCHEMA_VERSION) {
    throw new Error('This data was created by a newer version of the app.');
  }
  if (version === SCHEMA_VERSION) return;

  await db.withTransactionAsync(async () => {
    if (version < 1) await db.execAsync(VERSION_1);
    await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
  });
}
