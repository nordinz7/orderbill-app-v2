import type { CountryCode } from '@/lib/countries';
import { createDuplicateFinder, type Person } from '@/lib/duplicates';
import { formatPhone } from '@/lib/phone';

import { saveCustomer, type Customer } from './queries';
import type { Database } from './schema';

type Existing = Pick<Customer, 'name' | 'phone' | 'deleted_at'>;

/** Knows every customer, including deleted ones, which should be restored and not added twice. */
export async function loadDuplicateFinder(db: Database, country: CountryCode) {
  const finder = createDuplicateFinder<'active' | 'deleted'>(country);
  const rows = await db.getAllAsync<Existing>(
    // Active customers first, so they win when both match.
    'SELECT name, phone, deleted_at FROM customers ORDER BY deleted_at IS NOT NULL, id',
    []
  );
  for (const { name, phone, deleted_at } of rows) {
    finder.add({ name, phones: phone ? [phone] : [] }, deleted_at ? 'deleted' : 'active');
  }
  return finder;
}

/** Adds everyone who is not a customer yet and returns how many were added. */
export async function importCustomers(db: Database, people: Person[], country: CountryCode) {
  let added = 0;
  await db.withTransactionAsync(async () => {
    const finder = await loadDuplicateFinder(db, country);
    for (const person of people) {
      if (finder.find(person)) continue;
      const phone = person.phones[0] ? formatPhone(person.phones[0], country) : null;
      await saveCustomer(db, null, { name: person.name, phone, address: null });
      finder.add(person, 'active');
      added += 1;
    }
  });
  return added;
}
