import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { CountryField } from '@/components/country-field';
import { FormScreen } from '@/components/form-screen';
import { PhoneField } from '@/components/phone-field';
import { AppText, Button, Field } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useAlertError } from '@/hooks/use-alert-error';
import { useFormat, useSettings, useUpdateSettings } from '@/hooks/use-settings';
import { useTheme } from '@/hooks/use-theme';
import { COUNTRIES, toCountryCode, type CountryCode } from '@/lib/countries';
import { joinPhone, splitPhone } from '@/lib/phone';

export default function CompanyScreen() {
  const theme = useTheme();
  const { t } = useFormat();
  const settings = useSettings();
  const updateSettings = useUpdateSettings();
  const alertError = useAlertError();
  const [name, setName] = useState(settings.company_name);
  const [address, setAddress] = useState(settings.company_address);
  const [country, setCountry] = useState(() => toCountryCode(settings.country));
  const [phone, setPhone] = useState(() => splitPhone(settings.company_phone, country));
  const [order, setOrder] = useState(settings.order_description);
  const [payment, setPayment] = useState(settings.payment_description);
  const [opening, setOpening] = useState(settings.opening_description);
  const [busy, setBusy] = useState(false);

  const chooseCountry = (next: CountryCode) => {
    setCountry(next);
    // Follow the country, unless another prefix was chosen on purpose.
    if (phone.prefix === COUNTRIES[country].prefix) {
      setPhone({ ...phone, prefix: COUNTRIES[next].prefix });
    }
  };

  const save = async () => {
    setBusy(true);
    try {
      await updateSettings({
        company_name: name.trim(), company_address: address.trim(),
        company_phone: joinPhone(phone), country,
        order_description: order.trim(),
        payment_description: payment.trim(),
        opening_description: opening.trim(),
      });
      router.back();
    } catch (error) {
      setBusy(false);
      alertError(error);
    }
  };

  return (
    <FormScreen title={t('company')}>
      <Field label={t('companyName')} hint={t('companyHint')} value={name} onChangeText={setName} />
      <CountryField value={country} onChange={chooseCountry} />
      <Field optional multiline label={t('address')} value={address} onChangeText={setAddress} />
      <PhoneField value={phone} onChange={setPhone} />
      <View style={{ gap: Spacing.one }}>
        <AppText type="strong">{t('defaultDescriptions')}</AppText>
        <AppText type="small" color={theme.textSecondary}>{t('defaultDescriptionsHint')}</AppText>
      </View>
      <Field optional label={t('order')} value={order} onChangeText={setOrder} />
      <Field optional label={t('payment')} value={payment} onChangeText={setPayment} />
      <Field optional label={t('opening')} value={opening} onChangeText={setOpening} />
      <Button title={t('save')} busy={busy} onPress={save} />
    </FormScreen>
  );
}
