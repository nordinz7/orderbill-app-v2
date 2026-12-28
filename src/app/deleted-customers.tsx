import { Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';
import { FlatList, View } from 'react-native';

import { AppText, Button, Card, EmptyState, LoadState } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { listCustomers, setCustomerDeleted } from '@/db/queries';
import type { Database } from '@/db/schema';
import { useAlertError } from '@/hooks/use-alert-error';
import { notifyDataChanged, useDbQuery } from '@/hooks/use-db-query';
import { useFormat } from '@/hooks/use-settings';
import { useTheme } from '@/hooks/use-theme';
import { formatAmount } from '@/lib/money';

export default function DeletedCustomersScreen() {
  const db = useSQLiteContext();
  const theme = useTheme();
  const { t } = useFormat();
  const alertError = useAlertError();
  const run = useCallback((database: Database) => listCustomers(database, { deleted: true }), []);
  const { data, error } = useDbQuery(run);

  const restore = async (id: number) => {
    try {
      await setCustomerDeleted(db, id, false);
      notifyDataChanged();
    } catch (failure) {
      alertError(failure);
    }
  };

  return (
    <>
      <Stack.Screen options={{ title: t('deletedCustomers') }} />
      <FlatList
        data={data}
        keyExtractor={(customer) => String(customer.id)}
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: theme.background }}
        contentContainerStyle={{
          width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center',
          padding: Spacing.four, gap: Spacing.two,
        }}
        ListEmptyComponent={
          data ? <EmptyState icon="people" title={t('noDeleted')} /> : <LoadState error={error} />
        }
        renderItem={({ item }) => (
          <Card>
            <View
              style={{
                flexDirection: 'row', alignItems: 'center', gap: Spacing.three, padding: Spacing.four,
              }}>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText type="strong">{item.name}</AppText>
                <AppText type="small" color={theme.textSecondary}>
                  {`${t('balance')} ${formatAmount(item.balance)}`}
                </AppText>
              </View>
              <Button variant="soft" title={t('restoreCustomer')} onPress={() => restore(item.id)} />
            </View>
          </Card>
        )}
      />
    </>
  );
}
