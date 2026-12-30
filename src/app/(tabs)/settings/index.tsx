import { Stack, router } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { Alert, ScrollView, View } from 'react-native';

import { AppText, Card, Chip, Divider, Icon, Row, type IconName } from '@/components/ui';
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
const LANGUAGES: { value: Language; name: string }[] = [
  { value: 'en', name: 'English' },
  { value: 'ta', name: 'தமிழ்' },
];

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
          <Choice icon="language" label={t('language')}>
            {LANGUAGES.map(({ value, name }) => (
              <Chip
                key={value}
                title={name}
                selected={settings.language === value}
                onPress={() => change({ language: value })}
              />
            ))}
          </Choice>
          <Divider />
          <Choice icon="appearance" label={t('appearance')}>
            {THEMES.map((value) => (
              <Chip
                key={value}
                icon={value}
                title={t(value)}
                selected={settings.theme === value}
                onPress={() => change({ theme: value })}
              />
            ))}
          </Choice>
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

/** An icon in place of the label, which screen readers still read, beside the options. */
function Choice({ icon, label, children }: PropsWithChildren<{ icon: IconName; label: string }>) {
  return (
    <View
      style={{
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        gap: Spacing.three, paddingHorizontal: Spacing.four, paddingVertical: Spacing.two,
      }}>
      <View accessible accessibilityLabel={label}>
        <Icon name={icon} />
      </View>
      <View style={{ flexDirection: 'row', gap: Spacing.two }}>{children}</View>
    </View>
  );
}
