import type { Database } from './schema';

const DELETED_ENTRIES = `
  deleted_at IS NOT NULL
  OR customer_id IN (SELECT id FROM customers WHERE deleted_at IS NOT NULL)`;

/** What cleanDatabase would remove. Entries of a deleted customer count too. */
export async function countDeleted(db: Database) {
  const row = await db.getFirstAsync<{ customers: number; entries: number }>(
    `SELECT (SELECT COUNT(*) FROM customers WHERE deleted_at IS NOT NULL) AS customers,
       (SELECT COUNT(*) FROM entries WHERE ${DELETED_ENTRIES}) AS entries`,
    []
  );
  return row ?? { customers: 0, entries: 0 };
}

/** Removes deleted rows for good. */
export async function cleanDatabase(db: Database) {
  await db.withTransactionAsync(async () => {
    await db.execAsync(
      `DELETE FROM entries WHERE ${DELETED_ENTRIES};
       DELETE FROM customers WHERE deleted_at IS NOT NULL;`
    );
  });
}

/** Removes every record and setting, as on a new phone. */
export async function wipeDatabase(db: Database) {
  await db.withTransactionAsync(async () => {
    await db.execAsync('DELETE FROM entries; DELETE FROM customers; DELETE FROM settings;');
  });
}
