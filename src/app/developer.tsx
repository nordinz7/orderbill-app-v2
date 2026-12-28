import { Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { ActivityIndicator, Alert, ScrollView } from 'react-native';

import { Card, Divider, Row } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { cleanDatabase, countDeleted } from '@/db/maintenance';
import { useAlertError } from '@/hooks/use-alert-error';
import { notifyDataChanged, useDbQuery } from '@/hooks/use-db-query';
import { setDeletedEntry } from '@/hooks/use-deleted-entry';
import { useFormat, useSettings } from '@/hooks/use-settings';
import { useTheme } from '@/hooks/use-theme';
import { canUndoRestore, loadSample, wipeEverything } from '@/lib/backup-files';

export default function DeveloperScreen() {
  const db = useSQLiteContext();
  const theme = useTheme();
  const { t } = useFormat();
  const settings = useSettings();
  const alertError = useAlertError();
  const { data: deleted } = useDbQuery(countDeleted);
  const [busy, setBusy] = useState(false);
  // Loading again would replace the only copy of the real records with sample ones.
  const sampleLoaded = !!settings.sample_data && canUndoRestore();
  const nothingToClean = !deleted || deleted.customers + deleted.entries === 0;

  const attempt = async (job: () => Promise<void>, done: string) => {
    setBusy(true);
    try {
      await job();
      setDeletedEntry(null);
      Alert.alert(done);
    } catch (error) {
      alertError(error);
    } finally {
      notifyDataChanged();
      setBusy(false);
    }
  };

  const confirm = (title: string, hint: string, action: string, onPress: () => void) =>
    Alert.alert(title, hint, [
      { text: t('cancel'), style: 'cancel' },
      { text: action, style: 'destructive', onPress },
    ]);

  const load = () =>
    confirm(t('loadSampleTitle'), t('loadSampleHint'), t('restoreConfirm'), () =>
      attempt(() => loadSample(db), t('loadSampleDone'))
    );

  const clean = () =>
    confirm(t('cleanTitle'), t('cleanHint', { ...deleted }), t('delete'), () =>
      attempt(() => cleanDatabase(db), t('cleanDone'))
    );

  const wipe = () =>
    confirm(t('wipeTitle'), t('wipeHint'), t('wipeContinue'), () =>
      confirm(t('wipeAgainTitle'), t('wipeAgainHint'), t('wipe'), () =>
        attempt(() => wipeEverything(db), t('wipeDone'))
      )
    );

  return (
    <>
      <Stack.Screen options={{ title: t('developer') }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: theme.background }}
        contentContainerStyle={{
          width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center',
          padding: Spacing.four, gap: Spacing.five,
        }}>
        <Card>
          <Row
            action
            icon="sample"
            label={t('loadSample')}
            hint={t(sampleLoaded ? 'sampleLoaded' : 'loadSampleAbout')}
            disabled={busy || sampleLoaded}
            onPress={load}
          />
          <Divider />
          <Row
            action
            icon="clean"
            label={t('clean')}
            hint={nothingToClean ? t('nothingToClean') : t('cleanAbout', { ...deleted })}
            disabled={busy || nothingToClean}
            onPress={clean}
          />
        </Card>
        <Card>
          <Row
            destructive
            icon="delete"
            label={t('wipe')}
            hint={t('wipeAbout')}
            disabled={busy}
            onPress={wipe}
          />
        </Card>
        {busy && <ActivityIndicator />}
      </ScrollView>
    </>
  );
}
