import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useRef, useState } from 'react';
import { FlatList, Pressable, RefreshControl, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LedgerHeader, LedgerRow, LedgerTotal } from '@/components/ledger-table';
import { RangeFilter } from '@/components/range-filter';
import { ScrollButtons, useScrollEdges } from '@/components/scroll-buttons';
import { AppText, Button, Chip, EmptyState, IconButton, LoadState } from '@/components/ui';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { getCustomer, listEntries, setEntryDeleted, type EntryType } from '@/db/queries';
import type { Database } from '@/db/schema';
import { useAlertError } from '@/hooks/use-alert-error';
import { notifyDataChanged, useDbQuery } from '@/hooks/use-db-query';
import { setDeletedEntry, useDeletedEntry } from '@/hooks/use-deleted-entry';
import { useLedgerRange } from '@/hooks/use-ledger-range';
import { useFormat } from '@/hooks/use-settings';
import { useTheme } from '@/hooks/use-theme';
import { buildLedger, isUnpriced, type LedgerItem } from '@/lib/ledger';

export default function EntriesScreen() {
  const theme = useTheme();
  const { t } = useFormat();
  const insets = useSafeAreaInsets();
  const customerId = Number(useLocalSearchParams<{ id: string }>().id);
  const run = useCallback(
    async (db: Database) => ({
      customer: await getCustomer(db, customerId),
      entries: await listEntries(db, customerId),
    }),
    [customerId]
  );
  const { data, error } = useDbQuery(run);

  const [onlyUnpriced, setOnlyUnpriced] = useState(false);
  const { far, onScroll, onLayout, onContentHeight } = useScrollEdges();
  const list = useRef<FlatList<LedgerItem>>(null);
  // Newest entries are at the bottom, so stay there until the person scrolls away.
  const stickToEnd = useRef(true);

  const customer = data?.customer;
  const entries = data?.entries ?? [];
  const {
    range, setRange, chosenRange, lastPayment, hasEarlier, addEarlier,
  } = useLedgerRange(entries);
  const showUnpriced = onlyUnpriced && !!customer?.unpriced;
  const canPull = hasEarlier && !showUnpriced;
  const ledger = buildLedger(entries, range);
  const items: LedgerItem[] = showUnpriced
    ? entries.filter(isUnpriced).map((entry) => ({ kind: 'entry', key: `entry-${entry.id}`, entry }))
    : ledger.items;

  const openForm = (params: { id?: number; type?: EntryType; focus?: 'amount' }) => {
    if (params.id === undefined) stickToEnd.current = true;
    router.push({ pathname: '/entry-form', params: { customerId, ...params } });
  };
  const openDetails = () =>
    router.push({ pathname: '/customer/[id]/details', params: { id: customerId } });

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <Stack.Screen
        options={{
          title: customer?.name ?? '',
          headerTitle: ({ children }) => (
            <Pressable accessibilityRole="button" accessibilityHint={t('details')} onPress={openDetails}>
              <AppText type="strong" numberOfLines={1}>{children}</AppText>
            </Pressable>
          ),
          headerRight: () => (
            <View style={{ flexDirection: 'row' }}>
              <IconButton icon="info" label={t('details')} onPress={openDetails} />
              <IconButton
                icon="share"
                label={t('shareInvoice')}
                disabled={entries.length === 0}
                color={entries.length === 0 ? theme.border : undefined}
                onPress={() =>
                  router.push({
                    pathname: '/customer/[id]/invoice',
                    params: { id: customerId, from: chosenRange?.from ?? '', to: chosenRange?.to ?? '' },
                  })
                }
              />
            </View>
          ),
        }}
      />

      <View style={{ flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' }}>
        {entries.length > 0 && (
          <>
            <RangeFilter
              range={range}
              lastPayment={lastPayment}
              onChange={(next) => {
                stickToEnd.current = true;
                setOnlyUnpriced(false);
                setRange(next);
              }}>
              {!!customer?.unpriced && (
                <Chip
                  warning
                  title={t('notPriced', { n: customer.unpriced })}
                  selected={showUnpriced}
                  onPress={() => {
                    stickToEnd.current = showUnpriced;
                    setOnlyUnpriced(!showUnpriced);
                  }}
                />
              )}
            </RangeFilter>
            {canPull && (
              <AppText
                type="small"
                color={theme.textSecondary}
                style={{ textAlign: 'center', paddingBottom: Spacing.two }}>
                {t('pullForEarlier')}
              </AppText>
            )}
            <LedgerHeader theme={theme} />
          </>
        )}

        <FlatList
          ref={list}
          data={items}
          keyExtractor={(item) => item.key}
          renderItem={({ item }) => (
            <LedgerRow
              item={item}
              theme={theme}
              onPress={(id) => openForm({ id })}
              onSetPrice={(id) => openForm({ id, focus: 'amount' })}
            />
          )}
          initialNumToRender={20}
          refreshControl={
            <RefreshControl
              refreshing={false}
              enabled={canPull}
              tintColor={theme.tint}
              onRefresh={() => {
                if (!canPull) return;
                stickToEnd.current = false;
                addEarlier();
              }}
            />
          }
          scrollEventThrottle={100}
          onScroll={onScroll}
          onLayout={(event) => {
            onLayout(event);
            // The bar below grows and shrinks with the total and the undo message.
            if (stickToEnd.current) list.current?.scrollToEnd({ animated: false });
          }}
          onScrollBeginDrag={() => {
            stickToEnd.current = false;
          }}
          onContentSizeChange={(_, height) => {
            onContentHeight(height, stickToEnd.current);
            if (stickToEnd.current) list.current?.scrollToEnd({ animated: false });
          }}
          ListEmptyComponent={
            !data ? (
              <LoadState error={error} />
            ) : entries.length > 0 ? (
              <EmptyState icon="receipt" title={t('noEntriesFiltered')} />
            ) : (
              <EmptyState icon="receipt" title={t('noEntries')} hint={t('noEntriesHint')} />
            )
          }
        />

        <View style={{ position: 'relative' }}>
          <ScrollButtons
            far={far}
            bottom="100%"
            onTop={() => {
              stickToEnd.current = false;
              list.current?.scrollToOffset({ offset: 0, animated: true });
            }}
            onBottom={() => {
              // Rows not drawn yet have no height, so keep following the end as they appear.
              stickToEnd.current = true;
              list.current?.scrollToEnd({ animated: false });
            }}
          />
          <UndoBar customerId={customerId} />
          <View
            style={{
              gap: Spacing.three, padding: Spacing.three, paddingHorizontal: Spacing.four,
              paddingBottom: insets.bottom + Spacing.three,
              backgroundColor: theme.card, borderTopWidth: 1, borderColor: theme.border,
            }}>
            {items.length > 0 && !showUnpriced && (
              <LedgerTotal balance={ledger.balance} unpriced={ledger.unpriced} theme={theme} />
            )}
            <View style={{ flexDirection: 'row', gap: Spacing.three }}>
              <Button grow icon="add" title={t('addOrder')} onPress={() => openForm({ type: 'order' })} />
              <Button
                grow
                variant="success"
                icon="add"
                title={t('addPayment')}
                onPress={() => openForm({ type: 'payment' })}
              />
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

function UndoBar({ customerId }: { customerId: number }) {
  const db = useSQLiteContext();
  const theme = useTheme();
  const { t } = useFormat();
  const alertError = useAlertError();
  const deleted = useDeletedEntry();
  if (deleted?.customerId !== customerId) return null;

  const undo = async () => {
    try {
      await setEntryDeleted(db, deleted.id, false);
      setDeletedEntry(null);
      notifyDataChanged();
    } catch (error) {
      alertError(error);
    }
  };

  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        margin: Spacing.two, paddingLeft: Spacing.four, borderRadius: Radius.small,
        borderCurve: 'continuous', backgroundColor: theme.text,
      }}>
      <AppText color={theme.background}>{t('entryDeleted')}</AppText>
      <Pressable
        accessibilityRole="button"
        onPress={undo}
        style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: Spacing.four }}>
        <AppText type="strong" color={theme.background} style={{ textDecorationLine: 'underline' }}>
          {t('undo')}
        </AppText>
      </Pressable>
    </View>
  );
}
