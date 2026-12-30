import type { Customer } from '@/db/queries';

import { phoneMatches } from './phone';

/** Finds the text in a customer's name or phone number. */
export function matchesCustomer(customer: Pick<Customer, 'name' | 'phone'>, search: string) {
  const query = search.trim().toLowerCase();
  return customer.name.toLowerCase().includes(query) || phoneMatches(customer.phone ?? '', query);
}
