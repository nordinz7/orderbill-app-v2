import { Stack } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { CustomerPicker } from '@/components/customer-picker';
import { RangeFilter } from '@/components/range-filter';
import { AppText, Card, Divider, LoadState, Row } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { listCustomers, reportFigures } from '@/db/queries';
import type { Database } from '@/db/schema';
import { useDbQuery } from '@/hooks/use-db-query';
import { useFormat } from '@/hooks/use-settings';
import { useTheme } from '@/hooks/use-theme';
import { ALL_DATES } from '@/lib/dates';
import { formatAmount } from '@/lib/money';

export default function ReportsScreen() {
  const theme = useTheme();
  const { t } = useFormat();
  const [customerId, setCustomerId] = useState<number | null>(null);
  const [range, setRange] = useState(ALL_DATES);
  const run = useCallback(
    async (db: Database) => ({
      customers: await listCustomers(db),
      figures: await reportFigures(db, range, customerId),
    }),
    [range, customerId]
  );
  const { data, error } = useDbQuery(run);

  return (
    <>
      <Stack.Screen options={{ title: t('reports') }} />
      <ScrollView
        // Also covers the customer list opened from here, so one tap chooses while the keyboard is up.
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: theme.background }}
        contentContainerStyle={{
          width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center',
          paddingVertical: Spacing.four, gap: Spacing.two,
        }}>
        {error || !data ? (
          <LoadState error={error} />
        ) : (
          <>
            <View style={{ paddingHorizontal: Spacing.four }}>
              <CustomerPicker
                customers={data.customers}
                value={customerId}
                onChange={setCustomerId}
              />
            </View>
            <RangeFilter range={range} onChange={setRange} />
            <View style={{ paddingHorizontal: Spacing.four, gap: Spacing.two }}>
              {!range.from && !range.to && (
                <AppText type="smallStrong" color={theme.textSecondary}>{t('allDates')}</AppText>
              )}
              <Card>
                {data.figures.forward !== 0 && (
                  <>
                    <Row
                      label={t(range.from ? 'broughtForward' : 'openingBalance')}
                      value={formatAmount(data.figures.forward)}
                    />
                    <Divider />
                  </>
                )}
                <Row label={t('totalBilled')} value={formatAmount(data.figures.billed)} />
                <Divider />
                <Row
                  label={t('paymentsReceived')}
                  value={formatAmount(data.figures.paid)}
                  valueColor={theme.success}
                />
                <Divider />
                <Row label={t('totalOwed')} value={formatAmount(data.figures.owed)} />
                {data.figures.advance > 0 && (
                  <>
                    <Divider />
                    <Row
                      label={t('advance')}
                      value={formatAmount(data.figures.advance)}
                      valueColor={theme.success}
                    />
                  </>
                )}
              </Card>
              <Card>
                <Row label={t('orders')} value={String(data.figures.orders)} />
                {data.figures.unpriced > 0 && (
                  <>
                    <Divider />
                    <Row
                      label={t('ordersNotPriced')}
                      value={String(data.figures.unpriced)}
                      valueColor={theme.warning}
                    />
                  </>
                )}
              </Card>
            </View>
          </>
        )}
      </ScrollView>
    </>
  );
}
