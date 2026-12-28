import { router } from 'expo-router';
import { useState } from 'react';

import { CountryField } from '@/components/country-field';
import { FormScreen } from '@/components/form-screen';
import { Button, Field } from '@/components/ui';
import { useAlertError } from '@/hooks/use-alert-error';
import { useFormat, useSettings, useUpdateSettings } from '@/hooks/use-settings';
import { COUNTRIES, toCountryCode, type CountryCode } from '@/lib/countries';
import { formatPhone } from '@/lib/phone';

export default function CompanyScreen() {
  const { t } = useFormat();
  const settings = useSettings();
  const updateSettings = useUpdateSettings();
  const alertError = useAlertError();
  const [name, setName] = useState(settings.company_name);
  const [address, setAddress] = useState(settings.company_address);
  const [phone, setPhone] = useState(settings.company_phone);
  const [country, setCountry] = useState(() => toCountryCode(settings.country));
  const [currency, setCurrency] = useState(settings.currency);
  const [busy, setBusy] = useState(false);

  const chooseCountry = (next: CountryCode) => {
    setCountry(next);
    setCurrency(COUNTRIES[next].currency);
  };

  const save = async () => {
    setBusy(true);
    try {
      await updateSettings({
        company_name: name.trim(), company_address: address.trim(),
        company_phone: formatPhone(phone, country), country, currency: currency.trim(),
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
      <Field
        optional
        label={t('phone')}
        hint={t('prefixHint', { prefix: COUNTRIES[country].prefix })}
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
      />
      <Field
        label={t('currency')}
        value={currency}
        onChangeText={setCurrency}
        hint={t('currencyHint')}
        maxLength={5}
        autoCorrect={false}
      />
      <Button title={t('save')} busy={busy} onPress={save} />
    </FormScreen>
  );
}
