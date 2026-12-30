import { SegmentedControl } from '@expo/ui/community/segmented-control';
import { Stack, router } from 'expo-router';
import { Alert, ScrollView, View } from 'react-native';

import { AppText, Card, Divider, Row } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useAlertError } from '@/hooks/use-alert-error';
import { useBackupStatus } from '@/hooks/use-backup-status';
import { useDeveloperMode, useDeveloperTaps } from '@/hooks/use-developer-mode';
import {
  useFormat, useSettings, useUpdateSettings, type Settings, type ThemeChoice,
} from '@/hooks/use-settings';
import { useTheme } from '@/hooks/use-theme';
import { useVersion } from '@/hooks/use-version';
import type { Language } from '@/i18n/strings';

const THEMES: ThemeChoice[] = ['system', 'light', 'dark'];
const LANGUAGES: Language[] = ['en', 'ta'];

export default function SettingsScreen() {
  const theme = useTheme();
  const { t } = useFormat();
  const settings = useSettings();
  const version = useVersion();
  const backup = useBackupStatus();
  const updateSettings = useUpdateSettings();
  const alertError = useAlertError();
  const developerMode = useDeveloperMode();
  const onVersionTap = useDeveloperTaps(() => Alert.alert(t('developerOn'), t('developerOnHint')));

  const change = (values: Partial<Settings>) => updateSettings(values).catch(alertError);

  return (
    <>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: theme.background }}
        contentContainerStyle={{
          width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center',
          padding: Spacing.four, gap: Spacing.four,
        }}>
        <Card>
          <Row
            icon="company"
            label={t('company')}
            hint={settings.company_name || t('companyHint')}
            onPress={() => router.push('/company')}
          />
        </Card>
        <Card>
          <Row icon="reports" label={t('reports')} onPress={() => router.push('/reports')} />
          <Divider />
          <Row
            icon="backup"
            label={t('backup')}
            hint={backup.text}
            hintColor={backup.due ? theme.warning : undefined}
            onPress={() => router.push('/backup')}
          />
          <Divider />
          <Row
            icon="delete"
            label={t('deletedCustomers')}
            onPress={() => router.push('/deleted-customers')}
          />
        </Card>
        <Card>
          <Choice
            label={t('language')}
            values={['English', 'தமிழ்']}
            selected={LANGUAGES.indexOf(settings.language)}
            onSelect={(index) => change({ language: LANGUAGES[index] })}
          />
          <Divider />
          <Choice
            label={t('appearance')}
            values={THEMES.map((value) => t(value))}
            selected={THEMES.indexOf(settings.theme)}
            onSelect={(index) => change({ theme: THEMES[index] })}
          />
        </Card>
        {developerMode && (
          <Card>
            <Row icon="developer" label={t('developer')} onPress={() => router.push('/developer')} />
          </Card>
        )}
        {/* Not selectable, because text selection can swallow the taps. */}
        <AppText
          type="small"
          color={theme.textSecondary}
          suppressHighlighting
          onPress={onVersionTap}
          style={{ textAlign: 'center', paddingVertical: Spacing.three }}>
          {`${t('version')} ${version}`}
        </AppText>
      </ScrollView>
      <Stack.Screen options={{ title: t('settings') }} />
    </>
  );
}

/** A label beside its options, or above them when both do not fit on one line. */
function Choice({
  label, values, selected, onSelect,
}: {
  label: string;
  values: string[];
  selected: number;
  onSelect: (index: number) => void;
}) {
  return (
    <View
      style={{
        flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.two,
        paddingHorizontal: Spacing.four, paddingVertical: Spacing.three,
      }}>
      <AppText style={{ flexGrow: 1 }}>{label}</AppText>
      <View style={{ flexGrow: 1, flexBasis: values.length * 80 }}>
        <SegmentedControl
          values={values}
          selectedIndex={selected}
          onChange={(event) => onSelect(event.nativeEvent.selectedSegmentIndex)}
        />
      </View>
    </View>
  );
}
