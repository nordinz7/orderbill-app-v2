import { MenuView } from '@expo/ui/community/menu';
import { View } from 'react-native';

import { AppText, Field, Icon } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useFormat, useSettings } from '@/hooks/use-settings';
import { useTheme } from '@/hooks/use-theme';
import { COUNTRIES } from '@/lib/countries';
import { PHONE_PREFIXES, type PhoneParts } from '@/lib/phone';

const OTHER = 'other';
/** Fits the longest prefix, "+971", so the number gets the rest of the row. */
const SIZE = { width: 80, height: 52 };

/** "Other" is for prefixes that are not listed: the full number is then typed with its +. */
export function PhoneField({
  value, onChange,
}: { value: PhoneParts; onChange: (value: PhoneParts) => void }) {
  const theme = useTheme();
  const { t } = useFormat();
  const { language } = useSettings();
  const shown = value.prefix ? `+${value.prefix}` : t('otherPrefix');

  const actions = [
    ...PHONE_PREFIXES.map(({ prefix, countries }) => ({
      id: prefix,
      title: `+${prefix}  ${countries.map((code) => COUNTRIES[code][language]).join(' / ')}`,
      state: prefix === value.prefix ? ('on' as const) : ('off' as const),
    })),
    {
      id: OTHER,
      title: t('otherPrefix'),
      state: value.prefix ? ('off' as const) : ('on' as const),
    },
  ];

  return (
    <Field
      optional
      label={t('phone')}
      value={value.number}
      onChangeText={(number) => onChange({ ...value, number })}
      keyboardType="phone-pad"
      leading={
        <MenuView
          style={SIZE}
          actions={actions}
          onPressAction={({ nativeEvent }) =>
            onChange({ ...value, prefix: nativeEvent.event === OTHER ? '' : nativeEvent.event })
          }>
          <View
            accessible
            accessibilityRole="button"
            accessibilityLabel={`${t('phonePrefix')}, ${shown}`}
            style={{
              ...SIZE, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
              gap: Spacing.one, paddingHorizontal: Spacing.two, backgroundColor: theme.card,
              borderWidth: 1, borderColor: theme.border, borderRadius: Radius.small,
              borderCurve: 'continuous',
            }}>
            <AppText numberOfLines={1} adjustsFontSizeToFit style={{ flexShrink: 1 }}>
              {shown}
            </AppText>
            <Icon name="down" size={12} color={theme.textSecondary} />
          </View>
        </MenuView>
      }
    />
  );
}
