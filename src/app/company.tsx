import { router } from 'expo-router';
import { useState } from 'react';

import { FormScreen } from '@/components/form-screen';
import { Button, Field } from '@/components/ui';
import { useAlertError } from '@/hooks/use-alert-error';
import { useFormat, useSettings, useUpdateSettings } from '@/hooks/use-settings';

export default function CompanyScreen() {
  const { t } = useFormat();
  const settings = useSettings();
  const updateSettings = useUpdateSettings();
  const alertError = useAlertError();
  const [name, setName] = useState(settings.company_name);
  const [address, setAddress] = useState(settings.company_address);
  const [phone, setPhone] = useState(settings.company_phone);
  const [currency, setCurrency] = useState(settings.currency);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      await updateSettings({
        company_name: name.trim(), company_address: address.trim(),
        company_phone: phone.trim(), currency: currency.trim(),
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
      <Field optional multiline label={t('address')} value={address} onChangeText={setAddress} />
      <Field
        optional
        label={t('phone')}
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
      />
      <Field
        label={t('currency')}
        value={currency}
        onChangeText={setCurrency}
        placeholder="RM"
        maxLength={5}
        autoCorrect={false}
      />
      <Button title={t('save')} busy={busy} onPress={save} />
    </FormScreen>
  );
}
