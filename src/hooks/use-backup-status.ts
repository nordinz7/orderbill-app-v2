import { firstEntryCreatedAt } from '@/db/queries';
import { toDateString } from '@/lib/dates';
import { isBackupDue } from '@/lib/ledger';

import { useDbQuery } from './use-db-query';
import { useFormat, useSettings } from './use-settings';

/** When the last backup was made, and whether it is time for another. */
export function useBackupStatus() {
  const { t, date } = useFormat();
  const { last_backup_at } = useSettings();
  const { data: firstEntry } = useDbQuery(firstEntryCreatedAt);
  return {
    due: isBackupDue(last_backup_at || null, firstEntry ?? null, new Date()),
    text: last_backup_at
      ? t('lastBackup', { date: date(toDateString(new Date(last_backup_at)), true) })
      : t('neverBackedUp'),
  };
}
