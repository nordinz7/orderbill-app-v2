import { toDateString } from '@/lib/dates';

import type { Backup } from './backup';
import type { Customer, Entry } from './queries';
import { SCHEMA_VERSION } from './schema';

/** Made-up numbers: Indian mobile numbers never start with 5, so these reach nobody. */
const COMPANY = {
  company_name: 'Testing ABC Traders',
  company_address: '45 Sample Street, T. Nagar, Chennai 600017',
  company_phone: '+91 5827461930',
  country: 'IN',
};

/** The opening balance is in cents. Prices are cents per unit. */
const SAMPLES = [
  {
    name: "Ravi's Shop", phone: '+91 5719384026', address: '12 Example Road, Madurai 625001',
    months: 24, maxOrdersPerDay: 3, opening: 125000,
    items: [['Rice 10kg', 3850], ['Cooking oil 5kg', 3290], ['Sugar 1kg', 285], ['Flour 1kg', 310]],
  },
  {
    name: 'முருகன் ஸ்டோர்ஸ்', phone: '+91 5360917482', address: null,
    months: 18, maxOrdersPerDay: 2, opening: -50000,
    items: [['அரிசி', 3850], ['சர்க்கரை', 285], ['பருப்பு', 890]],
  },
  {
    name: 'Lakshmi Catering & Event Services', phone: '+91 5948203715', address: null,
    months: 13, maxOrdersPerDay: 1, opening: 0,
    items: [['Lunch boxes', 1250], ['Tea, coffee and assorted snacks for the morning meeting', 850], [null, 600]],
  },
] satisfies {
  name: string; phone: string | null; address: string | null;
  months: number; maxOrdersPerDay: number; opening: number;
  items: [string | null, number][];
}[];

/** Gives the same numbers every time, so the sample is the same on every load. */
function createRandom() {
  let seed = 1;
  /** A whole number from 0 up to, but not including, `limit`. */
  return (limit: number) => {
    seed = (seed * 48271) % 2147483647;
    return seed % limit;
  };
}

/** A company and three customers with one to two years of entries each, ending today. */
export function createSample(settings: Record<string, string>, now = new Date()): Backup {
  const random = createRandom();
  const timestamp = now.toISOString().slice(0, 19).replace('T', ' ');
  const stamps = { created_at: timestamp, updated_at: timestamp, deleted_at: null };
  const customers: Customer[] = [];
  const entries: Entry[] = [];

  SAMPLES.forEach(({ name, phone, address, months, maxOrdersPerDay, opening, items }, index) => {
    const customerId = index + 1;
    customers.push({ id: customerId, name, phone, address, ...stamps });

    let balance = 0;
    const add = (entry: Pick<Entry, 'type' | 'date' | 'description' | 'quantity' | 'amount'>) => {
      // A few deleted rows, so cleaning the database has something to remove.
      const deleted = entry.type === 'order' && random(50) === 0;
      entries.push({
        id: entries.length + 1, customer_id: customerId, ...entry, ...stamps,
        deleted_at: deleted ? timestamp : null,
      });
      if (!deleted) balance += (entry.type === 'payment' ? -1 : 1) * (entry.amount ?? 0);
    };

    const day = new Date(now.getFullYear(), now.getMonth() - months, now.getDate());
    const recent = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
    if (opening) {
      add({
        type: 'opening', date: toDateString(day), description: null, quantity: null, amount: opening,
      });
    }
    for (; day <= now; day.setDate(day.getDate() + 1)) {
      const date = toDateString(day);
      for (let left = 1 + random(maxOrdersPerDay); left > 0; left -= 1) {
        const [description, price] = items[random(items.length)];
        const quantity = (1 + random(40)) / 2;
        const unpriced = random(day >= recent ? 3 : 100) === 0;
        add({
          type: 'order', date, description, quantity,
          amount: unpriced ? null : Math.round(quantity * price),
        });
      }
      if (random(7) === 0 && balance > 10000) {
        // Whole hundreds, so some of the balance usually stays open.
        const amount = Math.floor((balance * (60 + random(41))) / 1000000) * 10000;
        if (amount > 0) add({ type: 'payment', date, description: null, quantity: null, amount });
      }
    }
  });

  return {
    app: 'orderbill',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    customers,
    entries,
    settings: { ...settings, ...COMPANY, sample_data: 'yes' },
  };
}
