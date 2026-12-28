import { Stack, router } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';

import { BalanceText } from '@/components/balance-text';
import { AppText, Button, EmptyState, Icon, IconButton, LoadState } from '@/components/ui';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { firstEntryCreatedAt, listCustomers, type CustomerWithTotals } from '@/db/queries';
import type { Database } from '@/db/schema';
import { useDbQuery } from '@/hooks/use-db-query';
import { useFormat, useSettings } from '@/hooks/use-settings';
import { useTheme } from '@/hooks/use-theme';
import { isBackupDue } from '@/lib/ledger';

const digits = (text: string) => text.replace(/\D/g, '');

function matches(customer: CustomerWithTotals, search: string) {
  const query = search.trim().toLowerCase();
  if (customer.name.toLowerCase().includes(query)) return true;
  return digits(query) !== '' && digits(customer.phone ?? '').includes(digits(query));
}

const addCustomer = () => router.push('/customer-form');

export default function CustomersScreen() {
  const theme = useTheme();
  const { t } = useFormat();
  const { last_backup_at } = useSettings();
  const [search, setSearch] = useState('');
  const run = useCallback(
    async (db: Database) => ({
      customers: await listCustomers(db),
      backupDue: isBackupDue(last_backup_at || null, await firstEntryCreatedAt(db), new Date()),
    }),
    [last_backup_at]
  );
  const { data, error } = useDbQuery(run);
  const customers = data?.customers.filter((customer) => matches(customer, search));

  return (
    <>
      <FlatList
        data={customers}
        keyExtractor={(customer) => String(customer.id)}
        renderItem={({ item }) => <CustomerRow customer={item} />}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={{ backgroundColor: theme.background }}
        contentContainerStyle={{
          width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center',
          padding: Spacing.four, gap: Spacing.two,
        }}
        ListHeaderComponent={data?.backupDue ? <BackupReminder /> : undefined}
        ListEmptyComponent={
          !data ? (
            <LoadState error={error} />
          ) : search ? (
            <EmptyState icon="search" title={t('noResults')} />
          ) : (
            <EmptyState icon="people" title={t('noCustomers')} hint={t('noCustomersHint')}>
              <Button icon="add" title={t('addCustomer')} onPress={addCustomer} />
            </EmptyState>
          )
        }
      />
      <Stack.Screen
        options={{
          title: t('customers'),
          headerRight: () => (
            <IconButton icon="add" label={t('addCustomer')} onPress={addCustomer} />
          ),
          headerSearchBarOptions: {
            placeholder: t('searchCustomers'),
            hideWhenScrolling: false,
            autoCapitalize: 'none',
            onChangeText: (event) => setSearch(event.nativeEvent.text),
            onCancelButtonPress: () => setSearch(''),
            onClose: () => setSearch(''),
          },
        }}
      />
    </>
  );
}

function CustomerRow({ customer }: { customer: CustomerWithTotals }) {
  const theme = useTheme();
  const { t } = useFormat();
  return (
    <View
      style={{
        flexDirection: 'row', alignItems: 'center', backgroundColor: theme.card,
        borderRadius: Radius.medium, borderCurve: 'continuous', borderWidth: 1,
        borderColor: theme.border, overflow: 'hidden',
      }}>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push({ pathname: '/customer/[id]', params: { id: customer.id } })}
        style={({ pressed }) => ({
          flex: 1, minHeight: 72, flexDirection: 'row', alignItems: 'center',
          gap: Spacing.three, paddingLeft: Spacing.four, paddingVertical: Spacing.three,
          backgroundColor: pressed ? theme.pressed : undefined,
        })}>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText type="strong" numberOfLines={2}>{customer.name}</AppText>
          {!!customer.phone && (
            <AppText type="small" color={theme.textSecondary}>{customer.phone}</AppText>
          )}
        </View>
        <BalanceText balance={customer.balance} unpriced={customer.unpriced} />
      </Pressable>
      <IconButton
        icon="edit"
        color={theme.textSecondary}
        label={`${t('edit')} ${customer.name}`}
        onPress={() => router.push({ pathname: '/customer-form', params: { id: customer.id } })}
      />
    </View>
  );
}

function BackupReminder() {
  const theme = useTheme();
  const { t } = useFormat();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.navigate('/settings')}
      style={{
        flexDirection: 'row', alignItems: 'center', gap: Spacing.three, padding: Spacing.four,
        marginBottom: Spacing.two, borderRadius: Radius.medium, borderCurve: 'continuous',
        backgroundColor: theme.warningSoft,
      }}>
      <Icon name="warning" color={theme.warning} />
      <View style={{ flex: 1, gap: 2 }}>
        <AppText type="strong" color={theme.warning}>{t('backupDue')}</AppText>
        <AppText type="small">{t('backupDueHint')}</AppText>
      </View>
    </Pressable>
  );
}
