import { readSettings, type Customer, type Entry } from './queries';
import { SCHEMA_VERSION, type Database, type Param } from './schema';

const CUSTOMER_COLUMNS = [
  'id', 'name', 'phone', 'address', 'created_at', 'updated_at', 'deleted_at',
] as const;
const ENTRY_COLUMNS = [
  'id', 'customer_id', 'type', 'date', 'description', 'quantity', 'amount',
  'created_at', 'updated_at', 'deleted_at',
] as const;

export type Backup = {
  app: 'orderbill';
  schemaVersion: number;
  exportedAt: string;
  customers: Customer[];
  entries: Entry[];
  settings: Record<string, string>;
};

export class BackupError extends Error {
  constructor(readonly reason: 'invalid' | 'newer') {
    super(reason);
  }
}

/** Includes deleted rows, so a restored phone can still undo a deletion. */
export async function createBackup(db: Database, now = new Date()): Promise<Backup> {
  return {
    app: 'orderbill',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    customers: await db.getAllAsync<Customer>('SELECT * FROM customers ORDER BY id', []),
    entries: await db.getAllAsync<Entry>('SELECT * FROM entries ORDER BY id', []),
    settings: await readSettings(db),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasColumns(row: unknown, columns: readonly string[]) {
  return (
    isRecord(row) &&
    columns.every((column) => {
      const value = row[column];
      return value === null || typeof value === 'string' || Number.isFinite(value);
    })
  );
}

export function parseBackup(text: string): Backup {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new BackupError('invalid');
  }
  if (!isRecord(data) || data.app !== 'orderbill' || !Number.isInteger(data.schemaVersion)) {
    throw new BackupError('invalid');
  }
  if ((data.schemaVersion as number) > SCHEMA_VERSION) throw new BackupError('newer');

  const { customers, entries, settings, exportedAt } = data;
  const valid =
    typeof exportedAt === 'string' &&
    !Number.isNaN(Date.parse(exportedAt)) &&
    Array.isArray(customers) &&
    customers.every((row) => hasColumns(row, CUSTOMER_COLUMNS)) &&
    Array.isArray(entries) &&
    entries.every((row) => hasColumns(row, ENTRY_COLUMNS)) &&
    isRecord(settings) &&
    Object.values(settings).every((value) => typeof value === 'string');
  if (!valid) throw new BackupError('invalid');
  return data as Backup;
}

/** Replaces everything. If any row is rejected, the current data is left as it was. */
export async function restoreBackup(db: Database, backup: Backup) {
  const insert = async (table: string, columns: readonly string[], rows: object[]) => {
    const sql = `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`;
    for (const row of rows) {
      await db.runAsync(sql, columns.map((column) => (row as Record<string, Param>)[column]));
    }
  };

  await db.withTransactionAsync(async () => {
    await db.execAsync('DELETE FROM entries; DELETE FROM customers; DELETE FROM settings;');
    await insert('customers', CUSTOMER_COLUMNS, backup.customers);
    await insert('entries', ENTRY_COLUMNS, backup.entries);
    await insert(
      'settings',
      ['key', 'value'],
      Object.entries(backup.settings).map(([key, value]) => ({ key, value }))
    );
  });
}
