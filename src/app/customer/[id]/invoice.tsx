import { Stack, useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useCallback, useRef, useState } from 'react';
import {
  Alert, RefreshControl, ScrollView, View, type HostInstance, type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';

import { InvoicePage } from '@/components/invoice-page';
import { RangeFilter } from '@/components/range-filter';
import { ScrollButtons, useScrollEdges } from '@/components/scroll-buttons';
import { AppText, Button, EmptyState, LoadState } from '@/components/ui';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { getCustomer, listEntries } from '@/db/queries';
import type { Database } from '@/db/schema';
import { useAlertError } from '@/hooks/use-alert-error';
import { useDbQuery } from '@/hooks/use-db-query';
import { useLedgerRange } from '@/hooks/use-ledger-range';
import { useFormat } from '@/hooks/use-settings';
import { useTheme } from '@/hooks/use-theme';
import { buildLedger, paginate } from '@/lib/ledger';

const ROWS_PER_PAGE = 25;

export default function InvoiceScreen() {
  const theme = useTheme();
  const { t } = useFormat();
  const insets = useSafeAreaInsets();
  const alertError = useAlertError();
  const params = useLocalSearchParams<{ id: string; from?: string; to?: string }>();
  const id = Number(params.id);
  const [sharing, setSharing] = useState<number | null>(null);
  const scroll = useRef<ScrollViewInstance>(null);
  const { far, onScroll, onLayout, onContentHeight } = useScrollEdges();
  const pageRefs = useRef<(HostInstance | null)[]>([]);
  const run = useCallback(
    async (db: Database) => ({
      customer: await getCustomer(db, id),
      entries: await listEntries(db, id),
    }),
    [id]
  );
  const { data, error } = useDbQuery(run);
  const { range, setRange, lastPayment, hasEarlier, addEarlier } = useLedgerRange(
    data?.entries ?? [],
    // Dates chosen on the entries screen.
    params.from || params.to ? { from: params.from || null, to: params.to || null } : null
  );

  if (!data?.customer) {
    return (
      <>
        <Stack.Screen options={{ title: t('invoice') }} />
        <LoadState error={data ? new Error('Customer not found') : error} />
      </>
    );
  }

  const { customer } = data;
  const ledger = buildLedger(data.entries, range);
  const pages = paginate(ledger.items, ROWS_PER_PAGE);

  const share = async (index: number) => {
    setSharing(index);
    try {
      const uri = await captureRef(pageRefs.current[index]!, {
        format: 'png', result: 'tmpfile', fileName: `invoice-${id}-${index + 1}-`,
      });
      await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png' });
    } catch (failure) {
      alertError(failure);
    } finally {
      setSharing(null);
    }
  };

  const confirmShare = (index: number) => {
    if (ledger.unpriced === 0) return void share(index);
    Alert.alert(t('unpricedTitle'), t('invoiceUnpriced', { n: ledger.unpriced }), [
      { text: t('cancel'), style: 'cancel' },
      { text: t('shareAnyway'), onPress: () => share(index) },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <Stack.Screen options={{ title: t('invoice') }} />
      <RangeFilter range={range} lastPayment={lastPayment} onChange={setRange} />
      <ScrollView
        ref={scroll}
        refreshControl={
          <RefreshControl
            refreshing={false}
            enabled={hasEarlier}
            tintColor={theme.tint}
            onRefresh={addEarlier}
          />
        }
        scrollEventThrottle={100}
        onScroll={onScroll}
        onLayout={onLayout}
        onContentSizeChange={(_, height) => onContentHeight(height)}
        contentContainerStyle={{
          width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center',
          // Leaves room for the scroll button below the last share button.
          padding: Spacing.three, paddingBottom: insets.bottom + 72, gap: Spacing.four,
        }}>
        {hasEarlier && (
          <AppText type="small" color={theme.textSecondary} style={{ textAlign: 'center' }}>
            {t('pullForEarlier')}
          </AppText>
        )}
        {ledger.unpriced > 0 && (
          <View
            style={{
              padding: Spacing.three, borderRadius: Radius.small, borderCurve: 'continuous',
              backgroundColor: theme.warningSoft,
            }}>
            <AppText type="small" color={theme.warning}>
              {t('invoiceUnpriced', { n: ledger.unpriced })}
            </AppText>
          </View>
        )}
        {pages.length === 0 && <EmptyState icon="receipt" title={t('noEntriesFiltered')} />}
        {pages.map((items, index) => (
          <View key={index} style={{ gap: Spacing.three }}>
            <View style={{ borderWidth: 1, borderColor: theme.border }}>
              <InvoicePage
                ref={(view) => {
                  pageRefs.current[index] = view;
                }}
                customer={customer}
                ledger={ledger}
                items={items}
                range={range}
                page={index + 1}
                pageCount={pages.length}
              />
            </View>
            <Button
              icon="share"
              busy={sharing === index}
              disabled={sharing !== null}
              title={
                pages.length === 1
                  ? t('shareInvoice')
                  : t('sharePage', { n: index + 1, total: pages.length })
              }
              onPress={() => confirmShare(index)}
            />
          </View>
        ))}
      </ScrollView>
      <ScrollButtons
        far={far}
        bottom={insets.bottom}
        onTop={() => scroll.current?.scrollTo({ y: 0, animated: true })}
        onBottom={() => scroll.current?.scrollToEnd({ animated: true })}
      />
    </View>
  );
}
