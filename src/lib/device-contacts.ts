import { Contact, ContactField, requestPermissionsAsync } from 'expo-contacts';

import type { CountryCode } from './countries';
import { createDuplicateFinder, type Person } from './duplicates';

export type DeviceContact = Person & { id: string };

export type ContactsResult =
  | { status: 'denied' }
  /** `limited` is iOS sharing only the contacts the person picked. */
  | { status: 'ready'; limited: boolean; contacts: DeviceContact[] };

const FIELDS = [ContactField.FULL_NAME, ContactField.PHONES] as const;

export async function loadDeviceContacts(country: CountryCode): Promise<ContactsResult> {
  const permission = await requestPermissionsAsync();
  if (!permission.granted) return { status: 'denied' };

  const details = await Contact.getAllDetails(FIELDS);
  // Phones often hold the same person twice, once per account.
  const seen = createDuplicateFinder<true>(country);
  const contacts: DeviceContact[] = [];
  for (const { id, fullName, phones } of details) {
    const numbers = (phones ?? []).map((phone) => phone.number?.trim() ?? '').filter(Boolean);
    const name = fullName?.trim() || numbers[0];
    if (!name) continue;
    const contact = { id, name, phones: numbers };
    if (seen.find(contact)) continue;
    seen.add(contact, true);
    contacts.push(contact);
  }
  contacts.sort((a, b) => a.name.localeCompare(b.name));
  return { status: 'ready', limited: permission.accessPrivileges === 'limited', contacts };
}

export async function chooseMoreContacts() {
  await Contact.presentAccessPicker();
}
