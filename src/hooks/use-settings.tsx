import { useSQLiteContext } from 'expo-sqlite';
import { createContext, use, useCallback, useEffect, type PropsWithChildren } from 'react';
import { Appearance } from 'react-native';

import { readSettings, writeSetting } from '@/db/queries';
import { months, strings, type Language, type StringKey } from '@/i18n/strings';
import { DEFAULT_COUNTRY, type CountryCode } from '@/lib/countries';
import { formatDate } from '@/lib/dates';

import { notifyDataChanged, useDbQuery } from './use-db-query';

export type ThemeChoice = 'system' | 'light' | 'dark';

const DEFAULTS = {
  theme: 'system' as ThemeChoice,
  language: 'en' as Language,
  company_name: '',
  company_address: '',
  company_phone: '',
  country: DEFAULT_COUNTRY as CountryCode,
  order_description: '',
  payment_description: '',
  opening_description: '',
  last_backup_at: '',
  /** Not empty while the records are the sample ones. */
  sample_data: '',
};

export type Settings = typeof DEFAULTS;

const SettingsContext = createContext<Settings>(DEFAULTS);

/** Renders nothing until settings are read, so the wrong language or theme never flashes. */
export function SettingsProvider({ children }: PropsWithChildren) {
  const { data, error } = useDbQuery(readSettings);
  const theme = data?.theme;

  useEffect(() => {
    Appearance.setColorScheme(theme === 'light' || theme === 'dark' ? theme : 'unspecified');
  }, [theme]);

  if (!data && !error) return null;
  return <SettingsContext value={{ ...DEFAULTS, ...data }}>{children}</SettingsContext>;
}

export const useSettings = () => use(SettingsContext);

export function useUpdateSettings() {
  const db = useSQLiteContext();
  return useCallback(
    async (values: Partial<Settings>) => {
      for (const [key, value] of Object.entries(values)) await writeSetting(db, key, value);
      notifyDataChanged();
    },
    [db]
  );
}

/** Text and dates in the chosen language. */
export function useFormat() {
  const { language } = useSettings();
  const lang: Language = language === 'ta' ? 'ta' : 'en';
  return {
    t: (key: StringKey, values: Record<string, string | number> = {}) =>
      strings[lang][key].replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? '')),
    date: (value: string, withYear = false) => formatDate(value, months[lang], withYear),
  };
}
