import { router } from 'expo-router';
import { useState } from 'react';

import { FormScreen } from '@/components/form-screen';
import { Button, Field } from '@/components/ui';
import { useAlertError } from '@/hooks/use-alert-error';
import { useFormat, useSettings, useUpdateSettings } from '@/hooks/use-settings';

export default function DefaultDescriptionsScreen() {
  const { t } = useFormat();
  const settings = useSettings();
  const updateSettings = useUpdateSettings();
  const alertError = useAlertError();
  const [order, setOrder] = useState(settings.order_description);
  const [payment, setPayment] = useState(settings.payment_description);
  const [opening, setOpening] = useState(settings.opening_description);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      await updateSettings({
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
    <FormScreen title={t('defaultDescriptions')}>
      <Field optional label={t('order')} value={order} onChangeText={setOrder} />
      <Field optional label={t('payment')} value={payment} onChangeText={setPayment} />
      <Field optional label={t('opening')} value={opening} onChangeText={setOpening} />
      <Button title={t('save')} busy={busy} onPress={save} />
    </FormScreen>
  );
}
