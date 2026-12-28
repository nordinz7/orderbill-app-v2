import { expect, test } from 'bun:test';

import { importCustomers } from '../src/db/import-customers';
import { listCustomers, saveCustomer, setCustomerDeleted } from '../src/db/queries';
import { COUNTRIES, toCountryCode } from '../src/lib/countries';
import { formatPhone, joinPhone, normalizePhone, phoneMatches, splitPhone } from '../src/lib/phone';
import { openTestDatabase } from './sqlite';

test('one number written many ways is the same number', () => {
  const ways = ['012-345 6789', '+60 12 345 6789', '60123456789', '0060123456789', '+60 (0)12-3456789'];
  for (const way of ways) expect(normalizePhone(way, 'MY')).toBe('+60123456789');
  expect(normalizePhone('6512 3456', 'SG')).toBe('+6565123456');
  expect(normalizePhone('+65 6512 3456', 'MY')).toBe('+6565123456');
  expect(normalizePhone('98765 43210', 'IN')).toBe('+919876543210');
  expect(normalizePhone('9198765432', 'IN')).toBe('+919198765432');
});

test('the prefix is added only to full local numbers', () => {
  expect(formatPhone('012-345 6789', 'MY')).toBe('+60 123456789');
  expect(formatPhone('+6565123456', 'MY')).toBe('+65 65123456');
  for (const other of ['', '999', '012-3456789 / 013-9876543']) {
    expect(formatPhone(other, 'MY')).toBe(other);
  }
});

test('a phone splits into prefix and number, and joins back', () => {
  expect(splitPhone('', 'MY')).toEqual({ prefix: '60', number: '' });
  expect(splitPhone('0123456789', 'MY')).toEqual({ prefix: '60', number: '123456789' });
  expect(splitPhone('+65 65123456', 'MY')).toEqual({ prefix: '65', number: '65123456' });
  expect(splitPhone('+971 501234567', 'MY')).toEqual({ prefix: '971', number: '501234567' });
  expect(joinPhone({ prefix: '60', number: '012-345 6789' })).toBe('+60 123456789');
  expect(joinPhone({ prefix: '65', number: '6512 3456' })).toBe('+65 65123456');
  expect(joinPhone({ prefix: '65', number: '12345' })).toBe('+65 12345');
  expect(joinPhone({ prefix: '60', number: '+65 6512 3456' })).toBe('+65 65123456');
  expect(joinPhone({ prefix: '60', number: ' ' })).toBe('');
  for (const kept of ['+49 30123456', '+60 999', '+1 4155550100', '012-3456789 / 013-9876543']) {
    expect(joinPhone(splitPhone(kept, 'MY'))).toBe(kept);
  }
});

test('search finds local and international forms', () => {
  expect(phoneMatches('+60 123456789', '012345')).toBe(true);
  expect(phoneMatches('+60 123456789', '6012')).toBe(true);
  expect(phoneMatches('+60 123456789', '999')).toBe(false);
  expect(phoneMatches('+60 123456789', 'ravi')).toBe(false);
});

test('import skips people who are already customers', async () => {
  const db = await openTestDatabase();
  await saveCustomer(db, null, { name: 'Ravi', phone: '0123456789', address: null });
  await saveCustomer(db, null, { name: 'Mala', phone: null, address: null });
  const gone = await saveCustomer(db, null, { name: 'Old', phone: '0191111111', address: null });
  await setCustomerDeleted(db, gone, true);
  const people = [
    { name: 'Ravi Shop', phones: ['+60 12-345 6789'] },
    { name: 'Second number', phones: ['0177777777', '012 345 6789'] },
    { name: ' mala ', phones: ['0132222222'] },
    { name: 'Old again', phones: ['0191111111'] },
    { name: 'Ravi', phones: ['0143333333'] },
    { name: 'Ravi twin', phones: ['014-333 3333'] },
    { name: 'No phone', phones: [] },
  ];
  expect(await importCustomers(db, people, 'MY')).toBe(2);
  expect((await listCustomers(db)).map((c) => [c.name, c.phone])).toEqual([
    ['Mala', null], ['No phone', null], ['Ravi', '0123456789'], ['Ravi', '+60 143333333'],
  ]);
  expect(await importCustomers(db, people, 'MY')).toBe(0);
});

test('an unknown country falls back to the default', () => {
  expect(COUNTRIES[toCountryCode('XX')].currency).toBe('RM');
  expect(toCountryCode('toString')).toBe('MY');
});
