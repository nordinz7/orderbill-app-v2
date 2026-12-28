import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { SheetPresentation } from '@/constants/theme';
import { DATABASE_NAME, migrate } from '@/db/schema';
import { SettingsProvider } from '@/hooks/use-settings';
import { useTheme } from '@/hooks/use-theme';

SplashScreen.preventAutoHideAsync();

export { ErrorBoundary } from 'expo-router';

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrate}>
      <SettingsProvider>
        <Navigation />
      </SettingsProvider>
    </SQLiteProvider>
  );
}

function Navigation() {
  const theme = useTheme();
  const isDark = useColorScheme() === 'dark';
  const base = isDark ? DarkTheme : DefaultTheme;

  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <ThemeProvider
      value={{
        ...base,
        colors: {
          ...base.colors,
          primary: theme.tint, background: theme.background, card: theme.card,
          text: theme.text, border: theme.border,
        },
      }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="customer-form" options={{ presentation: SheetPresentation }} />
        <Stack.Screen name="entry-form" options={{ presentation: SheetPresentation }} />
      </Stack>
    </ThemeProvider>
  );
}
