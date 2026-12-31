import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';
import { Alert } from 'react-native';

import { FormScreen } from '@/components/form-screen';
import { Button, Card, Divider, IconButton, LoadState, Row } from '@/components/ui';
import { getCustomer, setCustomerDeleted } from '@/db/queries';
import type { Database } from '@/db/schema';
import { useAlertError } from '@/hooks/use-alert-error';
import { notifyDataChanged, useDbQuery } from '@/hooks/use-db-query';
import { useFormat } from '@/hooks/use-settings';
import { useTheme } from '@/hooks/use-theme';
import { formatAmount } from '@/lib/money';

export default function CustomerDetailsScreen() {
  const db = useSQLiteContext();
  const theme = useTheme();
  const { t } = useFormat();
  const alertError = useAlertError();
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const run = useCallback((database: Database) => getCustomer(database, id), [id]);
  const { data: customer, error } = useDbQuery(run);

  if (!customer) {
    return (
      <FormScreen title={t('details')}>
        <LoadState error={customer === null ? new Error('Customer not found') : error} />
      </FormScreen>
    );
  }

  const remove = async () => {
    try {
      await setCustomerDeleted(db, id, true);
      router.dismissTo('/');
      notifyDataChanged();
    } catch (failure) {
      alertError(failure);
    }
  };

  const confirmDelete = () => {
    const hint =
      customer.balance > 0
        ? t('deleteCustomerOwes', { amount: formatAmount(customer.balance) })
        : customer.unpriced > 0
          ? t('deleteCustomerUnpriced', { n: customer.unpriced })
          : t('deleteCustomerHint');
    Alert.alert(t('deleteCustomerTitle', { name: customer.name }), hint, [
      { text: t('cancel'), style: 'cancel' },
      { text: t('delete'), style: 'destructive', onPress: remove },
    ]);
  };

  return (
    <FormScreen title={t('details')}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <IconButton
              icon="edit"
              label={t('editCustomer')}
              onPress={() => router.push({ pathname: '/customer-form', params: { id } })}
            />
          ),
        }}
      />
      <Card>
        <Row label={t('name')} value={customer.name} />
        <Divider />
        <Row label={t('phone')} value={customer.phone ?? '–'} />
        <Divider />
        <Row label={t('address')} value={customer.address ?? '–'} />
      </Card>
      <Card>
        {customer.opening !== 0 && (
          <>
            <Row label={t('openingBalance')} value={formatAmount(customer.opening)} />
            <Divider />
          </>
        )}
        <Row label={t('totalBilled')} value={formatAmount(customer.billed)} />
        <Divider />
        <Row label={t('totalPaid')} value={formatAmount(customer.paid)} valueColor={theme.success} />
        <Divider />
        <Row
          label={customer.balance < 0 ? t('advance') : t('balance')}
          value={formatAmount(Math.abs(customer.balance))}
          valueColor={customer.balance < 0 ? theme.success : undefined}
        />
        {customer.unpriced > 0 && (
          <>
            <Divider />
            <Row
              label={t('ordersNotPriced')}
              value={String(customer.unpriced)}
              valueColor={theme.warning}
            />
          </>
        )}
      </Card>
      <Button variant="danger" icon="delete" title={t('deleteCustomer')} onPress={confirmDelete} />
    </FormScreen>
  );
}
