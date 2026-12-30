import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert } from 'react-native';

import { FormScreen } from '@/components/form-screen';
import { AppText, Button, Card, Divider, Row } from '@/components/ui';
import { BackupError, type Backup } from '@/db/backup';
import { useAlertError } from '@/hooks/use-alert-error';
import { useBackupStatus } from '@/hooks/use-backup-status';
import { notifyDataChanged } from '@/hooks/use-db-query';
import { useFormat, useUpdateSettings } from '@/hooks/use-settings';
import { useTheme } from '@/hooks/use-theme';
import {
  canUndoRestore, pickBackup, replaceWithBackup, shareBackup, undoRestore,
} from '@/lib/backup-files';
import { toDateString } from '@/lib/dates';

export default function BackupScreen() {
  const db = useSQLiteContext();
  const theme = useTheme();
  const { t, date } = useFormat();
  const updateSettings = useUpdateSettings();
  const alertError = useAlertError();
  const status = useBackupStatus();
  const [busy, setBusy] = useState(false);
  const [undoAvailable, setUndoAvailable] = useState(canUndoRestore);

  /** Runs one job at a time and reports any failure. */
  const attempt = async (job: () => Promise<void>) => {
    setBusy(true);
    try {
      await job();
    } catch (error) {
      if (error instanceof BackupError) {
        Alert.alert(t('restore'), t(error.reason === 'newer' ? 'backupNewer' : 'backupInvalid'));
      } else {
        alertError(error);
      }
    } finally {
      setBusy(false);
      setUndoAvailable(canUndoRestore());
    }
  };

  const backUp = () =>
    attempt(async () => {
      await shareBackup(db);
      Alert.alert(t('backupSaved'), t('backupSavedHint'), [
        { text: t('notYet'), style: 'cancel' },
        { text: t('yes'), onPress: () => attempt(() => updateSettings({ last_backup_at: new Date().toISOString() })) },
      ]);
    });

  const replace = (backup: Backup) =>
    attempt(async () => {
      await replaceWithBackup(db, backup);
      notifyDataChanged();
      Alert.alert(t('restoreDone'));
    });

  const restore = () =>
    attempt(async () => {
      const backup = await pickBackup();
      if (!backup) return;
      const live = (rows: { deleted_at: string | null }[]) =>
        rows.filter((row) => !row.deleted_at).length;
      Alert.alert(
        t('restoreTitle'),
        t('restoreHint', {
          date: date(toDateString(new Date(backup.exportedAt)), true),
          customers: live(backup.customers),
          entries: live(backup.entries),
        }),
        [
          { text: t('cancel'), style: 'cancel' },
          { text: t('restoreConfirm'), style: 'destructive', onPress: () => replace(backup) },
        ]
      );
    });

  const confirmUndo = () =>
    Alert.alert(t('undoRestore'), t('undoRestoreHint'), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('undo'),
        style: 'destructive',
        onPress: () =>
          attempt(async () => {
            await undoRestore(db);
            notifyDataChanged();
          }),
      },
    ]);

  return (
    <FormScreen title={t('backup')}>
      <AppText
        color={status.due ? theme.warning : theme.textSecondary}
        style={{ textAlign: 'center' }}>
        {status.text}
      </AppText>
      <Button icon="backup" title={t('backupNow')} disabled={busy} onPress={backUp} />
      <Card>
        <Row action icon="restore" label={t('restore')} disabled={busy} onPress={restore} />
        {undoAvailable && (
          <>
            <Divider />
            <Row action icon="undo" label={t('undoRestore')} disabled={busy} onPress={confirmUndo} />
          </>
        )}
      </Card>
    </FormScreen>
  );
}
