import { beforeEach, expect, test } from 'bun:test';

import { createBackup, parseBackup, restoreBackup } from '../src/db/backup';
import { cleanDatabase, countDeleted, wipeDatabase } from '../src/db/maintenance';
import {
  listCustomers, listEntries, readSettings, saveCustomer, saveEntry, setCustomerDeleted,
  setEntryDeleted, writeSetting,
} from '../src/db/queries';
import { createSample } from '../src/db/sample';
import type { Database } from '../src/db/schema';
import { openTestDatabase } from './sqlite';

const NOW = new Date(2026, 11, 28, 12);
const order = {
  type: 'order', date: '2026-12-01', description: null, quantity: 1, amount: 100,
} as const;
let db: Database;

beforeEach(async () => {
  db = await openTestDatabase();
});

test('cleaning removes only deleted rows', async () => {
  const kept = await saveCustomer(db, null, { name: 'Kept', phone: null, address: null });
  const gone = await saveCustomer(db, null, { name: 'Gone', phone: null, address: null });
  const live = await saveEntry(db, null, kept, order);
  await setEntryDeleted(db, await saveEntry(db, null, kept, order), true);
  await saveEntry(db, null, gone, order);
  await setCustomerDeleted(db, gone, true);

  expect(await countDeleted(db)).toEqual({ customers: 1, entries: 2 });
  await cleanDatabase(db);
  const { customers, entries } = await createBackup(db);
  expect(customers.map((row) => row.id)).toEqual([kept]);
  expect(entries.map((row) => row.id)).toEqual([live]);
  expect(await countDeleted(db)).toEqual({ customers: 0, entries: 0 });
});

test('wiping leaves an empty database that still works', async () => {
  await restoreBackup(db, createSample({ language: 'ta' }, NOW));
  await wipeDatabase(db);
  expect(await createBackup(db)).toMatchObject({ customers: [], entries: [], settings: {} });
  await saveCustomer(db, null, { name: 'New', phone: null, address: null });
  expect(await listCustomers(db)).toHaveLength(1);
});

test('the sample loads with over a year of entries for each customer', async () => {
  await writeSetting(db, 'language', 'ta');
  await writeSetting(db, 'country', 'MY');
  const sample = createSample(await readSettings(db), NOW);
  await restoreBackup(db, parseBackup(JSON.stringify(sample)));

  const customers = await listCustomers(db);
  expect(customers).toHaveLength(3);
  for (const customer of customers) {
    const entries = await listEntries(db, customer.id);
    expect(entries.length).toBeGreaterThan(365);
    expect(entries[0].date <= '2025-12-28').toBe(true);
    expect(entries.at(-1)!.date).toBe('2026-12-28');
    expect(customer.unpriced).toBeGreaterThan(0);
  }
  expect((await countDeleted(db)).entries).toBeGreaterThan(0);
  expect(await readSettings(db)).toMatchObject({
    language: 'ta', country: 'IN', company_name: 'Testing ABC Traders', sample_data: 'yes',
  });
});
