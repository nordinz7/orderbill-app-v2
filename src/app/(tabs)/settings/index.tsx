import { SegmentedControl } from '@expo/ui/community/segmented-control';
import Constants from 'expo-constants';
import { Stack, router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState, type PropsWithChildren } from 'react';
import { Alert, ScrollView, View } from 'react-native';

import { AppText, Card, Divider, Row } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { BackupError, type Backup } from '@/db/backup';
import { useAlertError } from '@/hooks/use-alert-error';
import { notifyDataChanged } from '@/hooks/use-db-query';
import { useFormat, useSettings, useUpdateSettings, type ThemeChoice } from '@/hooks/use-settings';
import { useTheme } from '@/hooks/use-theme';
import type { Language } from '@/i18n/strings';
import {
  canUndoRestore, pickBackup, replaceWithBackup, shareBackup, undoRestore,
} from '@/lib/backup-files';
import { toDateString } from '@/lib/dates';

const THEMES: ThemeChoice[] = ['system', 'light', 'dark'];
const LANGUAGES: Language[] = ['en', 'ta'];
/** Such as "1.0.0 (c783b1a)". The commit is added in app.config.js. */
const VERSION = [
  Constants.expoConfig?.version ?? '–',
  Constants.expoConfig?.extra?.commit && `(${Constants.expoConfig.extra.commit})`,
].filter(Boolean).join(' ');

export default function SettingsScreen() {
  const db = useSQLiteContext();
  const theme = useTheme();
  const { t, date } = useFormat();
  const settings = useSettings();
  const updateSettings = useUpdateSettings();
  const alertError = useAlertError();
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

  const change = (values: Partial<typeof settings>) => attempt(() => updateSettings(values));

  const backUp = () =>
    attempt(async () => {
      await shareBackup(db);
      Alert.alert(t('backupSaved'), t('backupSavedHint'), [
        { text: t('notYet'), style: 'cancel' },
        { text: t('yes'), onPress: () => change({ last_backup_at: new Date().toISOString() }) },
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
    <>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: theme.background }}
        contentContainerStyle={{
          width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center',
          padding: Spacing.four, gap: Spacing.five,
        }}>
        <Section title={t('language')}>
          <SegmentedControl
            values={['English', 'தமிழ்']}
            selectedIndex={LANGUAGES.indexOf(settings.language)}
            onChange={(event) =>
              change({ language: LANGUAGES[event.nativeEvent.selectedSegmentIndex] })
            }
          />
        </Section>
        <Section title={t('appearance')}>
          <SegmentedControl
            values={THEMES.map((value) => t(value))}
            selectedIndex={THEMES.indexOf(settings.theme)}
            onChange={(event) => change({ theme: THEMES[event.nativeEvent.selectedSegmentIndex] })}
          />
        </Section>
        <Section title={t('data')}>
          <Card>
            <Row
              label={t('backupNow')}
              hint={
                settings.last_backup_at
                  ? t('lastBackup', {
                      date: date(toDateString(new Date(settings.last_backup_at)), true),
                    })
                  : t('neverBackedUp')
              }
              disabled={busy}
              onPress={backUp}
            />
            <Divider />
            <Row label={t('restore')} disabled={busy} onPress={restore} />
            {undoAvailable && (
              <>
                <Divider />
                <Row label={t('undoRestore')} disabled={busy} onPress={confirmUndo} />
              </>
            )}
          </Card>
        </Section>
        <Card>
          <Row
            label={t('company')}
            hint={settings.company_name || t('companyHint')}
            onPress={() => router.push('/company')}
          />
          <Divider />
          <Row
            label={t('importContacts')}
            hint={t('importContactsHint')}
            onPress={() => router.push('/import-contacts')}
          />
          <Divider />
          <Row label={t('deletedCustomers')} onPress={() => router.push('/deleted-customers')} />
          <Divider />
          <Row label={t('version')} value={VERSION} />
        </Card>
      </ScrollView>
      <Stack.Screen options={{ title: t('settings') }} />
    </>
  );
}

function Section({ title, children }: PropsWithChildren<{ title: string }>) {
  const theme = useTheme();
  return (
    <View style={{ gap: Spacing.two }}>
      <AppText type="smallStrong" color={theme.textSecondary}>{title}</AppText>
      {children}
    </View>
  );
}
