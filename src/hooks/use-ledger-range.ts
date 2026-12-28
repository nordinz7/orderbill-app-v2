import { useState } from 'react';

import type { Entry } from '@/db/queries';
import { ALL_DATES, since, type DateRange } from '@/lib/dates';
import { extendBack, lastPaymentDate } from '@/lib/ledger';

/** The dates to show: since the last payment, or everything without one, until others are chosen. */
export function useLedgerRange(entries: Entry[], initial: DateRange | null = null) {
  const [chosenRange, setRange] = useState(initial);
  const lastPayment = lastPaymentDate(entries);
  const range = chosenRange ?? (lastPayment ? since(lastPayment) : ALL_DATES);
  const earlierRange = extendBack(entries, range);
  return {
    range, setRange, lastPayment,
    /** Null while the dates follow the last payment. */
    chosenRange,
    hasEarlier: !!earlierRange,
    /** Adds the entries back to the payment before. */
    addEarlier: () => {
      if (earlierRange) setRange(earlierRange);
    },
  };
}
