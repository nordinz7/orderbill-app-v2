import { beforeEach, describe, expect, test } from 'bun:test';

import { BackupError, createBackup, parseBackup, restoreBackup } from '../src/db/backup';
import {
  getCustomer, listCustomers, listEntries, reportFigures, saveCustomer, saveEntry, setCustomerDeleted,
  setEntryDeleted, writeSetting, readSettings, type EntryInput,
} from '../src/db/queries';
import { migrate, type Database } from '../src/db/schema';
import { openTestDatabase } from './sqlite';

let db: Database;
let customer: number;

const entry = (input: Partial<EntryInput>): EntryInput => ({
  type: 'order', date: '2026-12-01', description: null,
  quantity: input.type && input.type !== 'order' ? null : 1, amount: null, ...input,
});
const add = (input: Partial<EntryInput>) => saveEntry(db, null, customer, entry(input));

beforeEach(async () => {
  db = await openTestDatabase();
  customer = await saveCustomer(db, null, { name: "Ravi's Shop", phone: null, address: null });
});

test('balance is opening plus priced orders minus payments', async () => {
  await add({ type: 'opening', amount: 10000 });
  await add({ quantity: 10, amount: 15000 });
  await add({ type: 'payment', amount: 20000 });
  await add({ quantity: 5 });
  expect(await getCustomer(db, customer)).toMatchObject({
    opening: 10000, billed: 15000, paid: 20000, balance: 5000, unpriced: 1,
  });
});

describe('report figures', () => {
  const all = { from: null, to: null };
  const december = { from: '2026-12-01', to: '2026-12-31' };
  let other: number;

  beforeEach(async () => {
    await add({ type: 'opening', date: '2026-10-01', amount: 9900 });
    await add({ date: '2026-11-30', amount: 100 });
    await add({ date: '2026-12-01', amount: 200 });
    await add({ date: '2026-12-15' });
    await add({ date: '2026-12-31', type: 'payment', amount: 50 });
    await add({ date: '2027-01-01', amount: 1000 });
    await setEntryDeleted(db, await add({ amount: 7000 }), true);
    other = await saveCustomer(db, null, { name: 'Mala', phone: null, address: null });
    await saveEntry(db, null, other, entry({ type: 'payment', date: '2026-12-10', amount: 400 }));
  });

  test('no filters cover everything', async () => {
    expect(await reportFigures(db, all, null)).toEqual({
      forward: 9900, orders: 4, billed: 1300, paid: 450, unpriced: 1, owed: 11150, advance: 400,
    });
  });

  test('dates include both ends, and the balance starts from earlier entries', async () => {
    expect(await reportFigures(db, december, null)).toEqual({
      forward: 10000, orders: 2, billed: 200, paid: 450, unpriced: 1, owed: 10150, advance: 400,
    });
  });

  test('forward takes off earlier payments and counts an opening inside the dates', async () => {
    expect(await reportFigures(db, { from: '2027-01-01', to: null }, null)).toEqual({
      forward: 9750, orders: 1, billed: 1000, paid: 0, unpriced: 0, owed: 11150, advance: 400,
    });
    expect(await reportFigures(db, { from: '2026-10-01', to: '2026-10-31' }, null)).toMatchObject({
      forward: 9900, billed: 0, paid: 0, owed: 9900, advance: 0,
    });
  });

  test('one customer', async () => {
    expect(await reportFigures(db, all, other)).toEqual({
      forward: 0, orders: 0, billed: 0, paid: 400, unpriced: 0, owed: 0, advance: 400,
    });
  });

  test('one customer and dates', async () => {
    expect(await reportFigures(db, december, customer)).toEqual({
      forward: 10000, orders: 2, billed: 200, paid: 50, unpriced: 1, owed: 10150, advance: 0,
    });
  });

  test('deleted customers are left out', async () => {
    await setCustomerDeleted(db, customer, true);
    expect(await reportFigures(db, all, null)).toMatchObject({ orders: 0, paid: 400, owed: 0 });
    await setCustomerDeleted(db, other, true);
    expect(await reportFigures(db, all, null)).toEqual({
      forward: 0, orders: 0, billed: 0, paid: 0, unpriced: 0, owed: 0, advance: 0,
    });
  });
});

test('deleted entries stop counting and can be undone', async () => {
  const id = await add({ amount: 15000 });
  await setEntryDeleted(db, id, true);
  expect((await getCustomer(db, customer))!.balance).toBe(0);
  expect(await listEntries(db, customer)).toHaveLength(0);
  await setEntryDeleted(db, id, false);
  expect((await getCustomer(db, customer))!.balance).toBe(15000);
});

test('one live opening entry, which can be re-added after deleting', async () => {
  const id = await add({ type: 'opening', amount: -5000 });
  await expect(add({ type: 'opening', amount: 1 })).rejects.toThrow();
  await setEntryDeleted(db, id, true);
  await add({ type: 'opening', amount: 1 });
  expect((await getCustomer(db, customer))!.balance).toBe(1);
});

test('bad rows are rejected', async () => {
  await expect(add({ type: 'payment' })).rejects.toThrow();
  await expect(add({ type: 'payment', amount: -1 })).rejects.toThrow();
  await expect(add({ quantity: null })).rejects.toThrow();
  await expect(add({ amount: 10.5 })).rejects.toThrow();
  await expect(add({ date: '1/12/2026' })).rejects.toThrow();
});

test('entries sort by date, then the order they were added', async () => {
  const late = await add({ date: '2026-12-05' });
  const first = await add({ date: '2026-12-01' });
  const second = await add({ date: '2026-12-01' });
  expect((await listEntries(db, customer)).map((e) => e.id)).toEqual([first, second, late]);
});

test('deleted customers move to their own list with their entries kept', async () => {
  await add({ amount: 100 });
  await setCustomerDeleted(db, customer, true);
  expect(await listCustomers(db)).toHaveLength(0);
  expect(await listCustomers(db, { deleted: true })).toMatchObject([{ balance: 100 }]);
});

test('migrating twice changes nothing', async () => {
  await migrate(db);
  expect(await listCustomers(db)).toHaveLength(1);
});

test('backup restores everything into a new phone', async () => {
  await add({ quantity: 2.5, amount: 15000, description: 'அரிசி' });
  await writeSetting(db, 'currency', 'RM');
  const backup = await createBackup(db);
  const other = await openTestDatabase();
  await saveCustomer(other, null, { name: 'Old data', phone: null, address: null });
  await restoreBackup(other, parseBackup(JSON.stringify(backup)));
  expect(await listCustomers(other)).toEqual(await listCustomers(db));
  expect(await listEntries(other, customer)).toEqual(await listEntries(db, customer));
  expect(await readSettings(other)).toEqual({ currency: 'RM' });
});

test('a damaged backup leaves the current data alone', async () => {
  await add({ amount: 15000 });
  const backup = await createBackup(db);
  backup.entries[0].customer_id = 999;
  await expect(restoreBackup(db, backup)).rejects.toThrow();
  expect((await getCustomer(db, customer))!.balance).toBe(15000);
});

test('files that are not usable backups are refused', async () => {
  const backup = await createBackup(db);
  const reason = (value: unknown) => {
    try {
      parseBackup(typeof value === 'string' ? value : JSON.stringify(value));
    } catch (error) {
      return (error as BackupError).reason;
    }
  };
  expect(reason('not json')).toBe('invalid');
  expect(reason({ hello: 1 })).toBe('invalid');
  expect(reason({ ...backup, customers: [{}] })).toBe('invalid');
  expect(reason({ ...backup, schemaVersion: 99 })).toBe('newer');
});
