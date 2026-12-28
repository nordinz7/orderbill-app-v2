import type { CountryCode } from './countries';
import { digitsOf, normalizePhone } from './phone';

export type Person = { name: string; phones: string[] };

/**
 * Two people are the same when they share a phone number, however it is written. A shared name
 * only counts when one of them has no phone, since two customers can both be called Kumar.
 */
export function createDuplicateFinder<T>(country: CountryCode) {
  const byPhone = new Map<string, T>();
  const byName = new Map<string, { withPhone?: T; withoutPhone?: T }>();

  const phoneKeys = (person: Person) =>
    person.phones.map((phone) => normalizePhone(phone, country) ?? digitsOf(phone)).filter(Boolean);
  const nameKey = (person: Person) => person.name.trim().replace(/\s+/g, ' ').toLowerCase();

  return {
    add(person: Person, value: T) {
      const keys = phoneKeys(person);
      keys.forEach((key) => byPhone.has(key) || byPhone.set(key, value));
      const names = byName.get(nameKey(person)) ?? {};
      if (keys.length > 0) names.withPhone ??= value;
      else names.withoutPhone ??= value;
      byName.set(nameKey(person), names);
    },
    find(person: Person): T | undefined {
      const keys = phoneKeys(person);
      for (const key of keys) {
        if (byPhone.has(key)) return byPhone.get(key);
      }
      const names = byName.get(nameKey(person));
      return names?.withoutPhone ?? (keys.length === 0 ? names?.withPhone : undefined);
    },
  };
}
