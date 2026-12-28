import { NativeTabs } from 'expo-router/native-tabs';

import { useFormat } from '@/hooks/use-settings';
import { useTheme } from '@/hooks/use-theme';

export default function TabsLayout() {
  const theme = useTheme();
  const { t } = useFormat();
  return (
    <NativeTabs
      tintColor={theme.tint}
      backgroundColor={process.env.EXPO_OS === 'android' ? theme.card : undefined}
      indicatorColor={theme.tintSoft}>
      <NativeTabs.Trigger name="(home)">
        <NativeTabs.Trigger.Icon sf="person.2.fill" md="group" />
        <NativeTabs.Trigger.Label>{t('customers')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Icon sf="gearshape.fill" md="settings" />
        <NativeTabs.Trigger.Label>{t('settings')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
