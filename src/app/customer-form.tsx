import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { FormScreen } from '@/components/form-screen';
import { Button, Field, LoadState } from '@/components/ui';
import { getCustomer, saveCustomer, type Customer } from '@/db/queries';
import type { Database } from '@/db/schema';
import { useAlertError } from '@/hooks/use-alert-error';
import { notifyDataChanged, useDbQuery } from '@/hooks/use-db-query';
import { useFormat, useSettings } from '@/hooks/use-settings';
import { COUNTRIES, toCountryCode } from '@/lib/countries';
import { formatPhone } from '@/lib/phone';

export default function CustomerFormScreen() {
  const { t } = useFormat();
  const params = useLocalSearchParams<{ id?: string }>();
  const id = params.id ? Number(params.id) : null;
  const run = useCallback(
    async (db: Database) => (id === null ? null : getCustomer(db, id)),
    [id]
  );
  const { data, error } = useDbQuery(run);

  return (
    <FormScreen modal title={t(id === null ? 'newCustomer' : 'editCustomer')}>
      {data === undefined ? <LoadState error={error} /> : <CustomerForm customer={data} />}
    </FormScreen>
  );
}

function CustomerForm({ customer }: { customer: Customer | null }) {
  const db = useSQLiteContext();
  const { t } = useFormat();
  const alertError = useAlertError();
  const country = toCountryCode(useSettings().country);
  const [name, setName] = useState(customer?.name ?? '');
  const [phone, setPhone] = useState(customer?.phone ?? '');
  const [address, setAddress] = useState(customer?.address ?? '');
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setSubmitted(true);
    if (!name.trim()) return;
    setBusy(true);
    try {
      const id = await saveCustomer(db, customer?.id ?? null, {
        name: name.trim(), phone: formatPhone(phone, country) || null, address: address.trim() || null,
      });
      notifyDataChanged();
      if (customer) router.back();
      else router.replace({ pathname: '/customer/[id]', params: { id } });
    } catch (error) {
      setBusy(false);
      alertError(error);
    }
  };

  return (
    <>
      <Field
        label={t('name')}
        value={name}
        onChangeText={setName}
        autoFocus={!customer}
        autoCapitalize="words"
        error={submitted && !name.trim() ? t('nameRequired') : undefined}
      />
      <Field
        optional
        label={t('phone')}
        hint={t('prefixHint', { prefix: COUNTRIES[country].prefix })}
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
      />
      <Field optional multiline label={t('address')} value={address} onChangeText={setAddress} />
      <Button title={t('save')} busy={busy} onPress={save} />
    </>
  );
}
