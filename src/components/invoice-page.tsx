import type { Ref } from 'react';
import { View, type HostInstance } from 'react-native';

import { LedgerHeader, LedgerRow } from '@/components/ledger-table';
import { AppText } from '@/components/ui';
import { Colors, Spacing } from '@/constants/theme';
import type { Customer, Entry } from '@/db/queries';
import { useFormat, useSettings } from '@/hooks/use-settings';
import { today, type DateRange } from '@/lib/dates';
import type { Ledger, LedgerItem } from '@/lib/ledger';

const theme = Colors.light;

/** The picture that gets shared. Always light, whatever the phone's theme is. */
export function InvoicePage({
  ref, customer, ledger, items, range, page, pageCount,
}: {
  ref: Ref<HostInstance>;
  customer: Customer;
  ledger: Ledger;
  items: LedgerItem[];
  range: DateRange;
  page: number;
  pageCount: number;
}) {
  const { t, money, date } = useFormat();
  const company = useSettings();
  const dates = ledger.items
    .filter((item): item is { kind: 'entry'; key: string; entry: Entry } => item.kind === 'entry')
    .map((item) => item.entry.date);
  const from = range.from ?? dates[0] ?? today();
  const to = range.to ?? dates.at(-1) ?? today();
  const small = { type: 'small', color: theme.textSecondary } as const;

  const totals = [
    [t('totalBilled'), ledger.billed],
    [t('totalPaid'), ledger.paid],
  ] as const;

  return (
    <View ref={ref} collapsable={false} style={{ backgroundColor: theme.card, paddingVertical: Spacing.four }}>
      <View style={{ paddingHorizontal: Spacing.four, paddingBottom: Spacing.four, gap: Spacing.four }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.four }}>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText type="title" color={theme.tint}>{company.company_name || t('invoice')}</AppText>
            {!!company.company_address && <AppText {...small}>{company.company_address}</AppText>}
            {!!company.company_phone && <AppText {...small}>{company.company_phone}</AppText>}
          </View>
          {!!company.company_name && (
            <AppText type="strong" color={theme.text}>{t('invoice')}</AppText>
          )}
        </View>
        <View style={{ gap: 2 }}>
          <AppText {...small}>{t('billTo')}</AppText>
          <AppText type="strong" color={theme.text}>{customer.name}</AppText>
          {!!customer.address && <AppText {...small}>{customer.address}</AppText>}
          {!!customer.phone && <AppText {...small}>{customer.phone}</AppText>}
        </View>
        <AppText {...small}>{`${date(from, true)} – ${date(to, true)}`}</AppText>
      </View>

      <LedgerHeader theme={theme} />
      {items.map((item) => (
        <LedgerRow key={item.key} item={item} theme={theme} />
      ))}

      {page === pageCount && (
        <View style={{ paddingHorizontal: Spacing.four, paddingTop: Spacing.four, gap: Spacing.two }}>
          {totals.map(([label, value]) => (
            <View key={label} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <AppText {...small}>{label}</AppText>
              <AppText type="small" color={theme.text}>{money(value)}</AppText>
            </View>
          ))}
          <View
            style={{
              flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.three,
              paddingTop: Spacing.three, borderTopWidth: 2, borderColor: theme.tint,
            }}>
            <AppText type="strong" color={theme.text} style={{ flexShrink: 1 }}>
              {t(ledger.balance < 0 ? 'advance' : 'balanceDue')}
            </AppText>
            <AppText type="title" color={theme.tint}>{money(Math.abs(ledger.balance))}</AppText>
          </View>
          {ledger.unpriced > 0 && (
            <AppText type="small" color={theme.warning} style={{ textAlign: 'right' }}>
              {t('notPriced', { n: ledger.unpriced })}
            </AppText>
          )}
        </View>
      )}
      {pageCount > 1 && (
        <AppText {...small} style={{ textAlign: 'center', paddingTop: Spacing.four }}>
          {t('page', { n: page, total: pageCount })}
        </AppText>
      )}
    </View>
  );
}
