import { Stack, router } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useFormat } from '@/hooks/use-settings';
import { useTheme } from '@/hooks/use-theme';

/** Scrolling form that stays above the keyboard. Modal forms get a Cancel button on iOS. */
export function FormScreen({
  title, modal, children,
}: PropsWithChildren<{ title: string; modal?: boolean }>) {
  const theme = useTheme();
  const { t } = useFormat();
  const insets = useSafeAreaInsets();
  const showCancel = modal && process.env.EXPO_OS === 'ios';
  return (
    <KeyboardAvoidingView
      behavior="padding"
      enabled={process.env.EXPO_OS === 'android'}
      keyboardVerticalOffset={insets.top + 64}
      style={{ flex: 1, backgroundColor: theme.background }}>
      <Stack.Screen
        options={{
          title,
          headerLeft: showCancel
            ? () => (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.back()}
                  style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: Spacing.two }}>
                  <AppText color={theme.tint}>{t('cancel')}</AppText>
                </Pressable>
              )
            : undefined,
        }}
      />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center',
          padding: Spacing.four, paddingBottom: insets.bottom + Spacing.five, gap: Spacing.five,
        }}>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
