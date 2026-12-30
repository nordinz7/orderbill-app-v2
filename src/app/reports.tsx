import { Stack, router } from 'expo-router';
import { Fragment, useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { AppText, Card, Chip, Divider, LoadState, Row } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { listCustomers, periodTotals } from '@/db/queries';
import type { Database } from '@/db/schema';
import { useDbQuery } from '@/hooks/use-db-query';
import { useFormat } from '@/hooks/use-settings';
import { useTheme } from '@/hooks/use-theme';
import { ALL_DATES, monthRange, yearRange } from '@/lib/dates';
import { summarizeBalances } from '@/lib/ledger';
import { formatAmount } from '@/lib/money';

const PERIODS = {
  thisMonth: () => monthRange(0),
  lastMonth: () => monthRange(-1),
  thisYear: () => yearRange(),
  allDates: () => ALL_DATES,
};
type Period = keyof typeof PERIODS;
const PERIOD_KEYS = Object.keys(PERIODS) as Period[];

const readBalances = async (db: Database) => summarizeBalances(await listCustomers(db));

export default function ReportsScreen() {
  const theme = useTheme();
  const { t } = useFormat();
  const [period, setPeriod] = useState<Period>('thisMonth');
  const readTotals = useCallback((db: Database) => periodTotals(db, PERIODS[period]()), [period]);
  const { data: totals, error: totalsError } = useDbQuery(readTotals);
  const { data: balances, error: balancesError } = useDbQuery(readBalances);
  const error = totalsError ?? balancesError;

  return (
    <>
      <Stack.Screen options={{ title: t('reports') }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: theme.background }}
        contentContainerStyle={{
          width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center',
          padding: Spacing.four, gap: Spacing.four,
        }}>
        {error || !totals || !balances ? (
          <LoadState error={error} />
        ) : (
          <>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
              {PERIOD_KEYS.map((key) => (
                <Chip
                  key={key}
                  title={t(key)}
                  selected={period === key}
                  onPress={() => setPeriod(key)}
                />
              ))}
            </View>
            <Card>
              <Row label={t('totalBilled')} value={formatAmount(totals.billed)} />
              <Divider />
              <Row
                label={t('paymentsReceived')}
                value={formatAmount(totals.paid)}
                valueColor={theme.success}
              />
              {totals.unpriced > 0 && (
                <>
                  <Divider />
                  <Row
                    label={t('ordersNotPriced')}
                    value={String(totals.unpriced)}
                    valueColor={theme.warning}
                  />
                </>
              )}
            </Card>
            <AppText type="smallStrong" color={theme.textSecondary} style={{ marginTop: Spacing.two }}>
              {t('owedNow')}
            </AppText>
            <Card>
              <Row label={t('totalOwed')} value={formatAmount(balances.owed)} />
              {balances.advance > 0 && (
                <>
                  <Divider />
                  <Row
                    label={t('advance')}
                    value={formatAmount(balances.advance)}
                    valueColor={theme.success}
                  />
                </>
              )}
            </Card>
            {balances.owing.length > 0 && (
              <Card>
                {balances.owing.map((customer, index) => (
                  <Fragment key={customer.id}>
                    {index > 0 && <Divider />}
                    <Row
                      label={customer.name}
                      value={formatAmount(customer.balance)}
                      onPress={() =>
                        router.push({ pathname: '/customer/[id]', params: { id: customer.id } })
                      }
                    />
                  </Fragment>
                ))}
              </Card>
            )}
          </>
        )}
      </ScrollView>
    </>
  );
}
