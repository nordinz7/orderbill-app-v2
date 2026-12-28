import { Host, Picker } from '@expo/ui';
import { View } from 'react-native';

import { AppText } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useFormat, useSettings } from '@/hooks/use-settings';
import { useTheme } from '@/hooks/use-theme';
import { COUNTRIES, COUNTRY_CODES, type CountryCode } from '@/lib/countries';

export function CountryField({
  value, onChange,
}: { value: CountryCode; onChange: (value: CountryCode) => void }) {
  const theme = useTheme();
  const { t } = useFormat();
  const { language } = useSettings();
  return (
    <View style={{ gap: Spacing.two }}>
      <View
        style={{
          minHeight: 52, flexDirection: 'row', alignItems: 'center',
          justifyContent: 'space-between', gap: Spacing.two, paddingHorizontal: Spacing.four,
          backgroundColor: theme.card, borderWidth: 1, borderColor: theme.border,
          borderRadius: Radius.small, borderCurve: 'continuous',
        }}>
        <AppText type="smallStrong">{t('country')}</AppText>
        <Host matchContents>
          <Picker selectedValue={value} onValueChange={onChange} accessibilityLabel={t('country')}>
            {COUNTRY_CODES.map((code) => (
              <Picker.Item key={code} value={code} label={COUNTRIES[code][language]} />
            ))}
          </Picker>
        </Host>
      </View>
      <AppText type="small" color={theme.textSecondary}>
        {t('countryHint', { currency: COUNTRIES[value].currency, prefix: COUNTRIES[value].prefix })}
      </AppText>
    </View>
  );
}
