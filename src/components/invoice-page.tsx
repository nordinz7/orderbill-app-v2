import type { ComponentProps, Ref } from 'react';
import { View, type HostInstance, type TextProps } from 'react-native';

import { AppText } from '@/components/ui';
import { Colors, Spacing } from '@/constants/theme';
import type { Customer, Entry } from '@/db/queries';
import { useFormat, useSettings } from '@/hooks/use-settings';
import { COUNTRIES, toCountryCode } from '@/lib/countries';
import { today, type DateRange } from '@/lib/dates';
import { isUnpriced, signedAmount, type Ledger, type LedgerItem } from '@/lib/ledger';
import { formatAmount, formatMoney } from '@/lib/money';

const theme = Colors.light;
const COLUMN = { date: 72, quantity: 60, amount: 88 };
const NUMBERS = { textAlign: 'right', fontVariant: ['tabular-nums'] } as const;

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
  const { t, date } = useFormat();
  const company = useSettings();
  const dates = ledger.items
    .filter((item): item is { kind: 'entry'; key: string; entry: Entry } => item.kind === 'entry')
    .map((item) => item.entry.date);
  const from = range.from ?? dates[0] ?? today();
  const to = range.to ?? dates.at(-1) ?? today();
  const hasCompany = !!(company.company_name || company.company_address || company.company_phone);

  return (
    <View
      ref={ref}
      collapsable={false}
      style={{ backgroundColor: theme.card, padding: Spacing.three, gap: Spacing.two }}>
      {hasCompany && (
        <View
          style={{
            alignItems: 'center', paddingBottom: Spacing.two,
            borderBottomWidth: 1, borderColor: theme.tint,
          }}>
          {!!company.company_name && (
            <InvoiceText strong size={18} color={theme.tint} style={{ textAlign: 'center' }}>
              {company.company_name}
            </InvoiceText>
          )}
          {!!company.company_address && (
            <InvoiceText color={theme.textSecondary} style={{ textAlign: 'center' }}>
              {company.company_address}
            </InvoiceText>
          )}
          {!!company.company_phone && (
            <InvoiceText color={theme.textSecondary}>{company.company_phone}</InvoiceText>
          )}
        </View>
      )}

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.three }}>
        <View style={{ flex: 1 }}>
          <InvoiceText color={theme.textSecondary}>{t('billTo')}</InvoiceText>
          <InvoiceText strong size={14}>{customer.name}</InvoiceText>
          {!!customer.address && (
            <InvoiceText color={theme.textSecondary}>{customer.address}</InvoiceText>
          )}
          {!!customer.phone && (
            <InvoiceText color={theme.textSecondary}>{customer.phone}</InvoiceText>
          )}
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <InvoiceText strong size={14}>{t('invoice')}</InvoiceText>
          <InvoiceText color={theme.textSecondary}>
            {`${date(from, true)} – ${date(to, true)}`}
          </InvoiceText>
          {pageCount > 1 && (
            <InvoiceText color={theme.textSecondary}>
              {t('page', { n: page, total: pageCount })}
            </InvoiceText>
          )}
        </View>
      </View>

      <View
        style={{
          gap: 1, paddingBottom: 3, borderWidth: 1, borderColor: theme.border, borderRadius: 6,
          overflow: 'hidden',
        }}>
        <View
          style={{
            flexDirection: 'row', marginBottom: 2, paddingVertical: 4,
            backgroundColor: theme.pressed,
          }}>
          <HeaderCell width={COLUMN.date}>{t('date')}</HeaderCell>
          <HeaderCell>{t('description')}</HeaderCell>
          <HeaderCell width={COLUMN.quantity} style={NUMBERS}>{t('qty')}</HeaderCell>
          <HeaderCell width={COLUMN.amount} style={NUMBERS}>{t('amount')}</HeaderCell>
        </View>
        {items.map((item) => (
          <InvoiceRow key={item.key} item={item} />
        ))}
      </View>

      {page === pageCount && (
        <View>
          <View
            style={{
              flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between',
              gap: Spacing.three, paddingHorizontal: 6,
            }}>
            <InvoiceText strong size={14} style={{ flexShrink: 1 }}>
              {t(ledger.balance < 0 ? 'advance' : 'balanceDue')}
            </InvoiceText>
            <InvoiceText strong size={18} color={theme.tint} style={NUMBERS}>
              {formatMoney(Math.abs(ledger.balance), COUNTRIES[toCountryCode(company.country)].currency)}
            </InvoiceText>
          </View>
          {ledger.unpriced > 0 && (
            <InvoiceText color={theme.warning} style={{ textAlign: 'right', paddingHorizontal: 6 }}>
              {t('notPriced', { n: ledger.unpriced })}
            </InvoiceText>
          )}
        </View>
      )}
    </View>
  );
}

function InvoiceRow({ item }: { item: LedgerItem }) {
  const { t, date } = useFormat();

  if (item.kind !== 'entry') {
    // Bold on a shaded band, so a running balance is not read as another entry.
    const label = t(item.kind === 'forward' ? 'broughtForward' : 'balance');
    return (
      <View style={{ flexDirection: 'row', backgroundColor: theme.background }}>
        <Cell strong>{label}</Cell>
        <Cell strong width={COLUMN.amount} style={NUMBERS}>
          {formatAmount(item.balance)}
        </Cell>
      </View>
    );
  }

  const { entry } = item;
  const unpriced = isUnpriced(entry);
  return (
    <View
      style={{ flexDirection: 'row', backgroundColor: unpriced ? theme.warningSoft : undefined }}>
      <Cell width={COLUMN.date}>{date(entry.date)}</Cell>
      <Cell>{entry.description || t(entry.type)}</Cell>
      <Cell width={COLUMN.quantity} style={NUMBERS}>{entry.quantity ?? ''}</Cell>
      <Cell
        width={COLUMN.amount}
        color={unpriced ? theme.warning : entry.type === 'payment' ? theme.success : theme.text}
        style={NUMBERS}>
        {unpriced ? '–' : formatAmount(signedAmount(entry))}
      </Cell>
    </View>
  );
}

/**
 * Shrinks to stay on one line, since a long heading would break inside the word.
 * Not bold and on a darker band, so it is not read as a balance row.
 */
function HeaderCell(props: ComponentProps<typeof Cell>) {
  return (
    <Cell size={14} color={theme.textSecondary} numberOfLines={1} adjustsFontSizeToFit {...props} />
  );
}

/** One table cell. Fills the space left when it has no width. */
function Cell({ width, style, ...props }: InvoiceTextProps & { width?: number }) {
  return (
    <View
      style={{
        width, flex: width === undefined ? 1 : undefined, paddingHorizontal: 6, paddingVertical: 3,
      }}>
      <InvoiceText {...props} style={style} />
    </View>
  );
}

type InvoiceTextProps = TextProps & { strong?: boolean; size?: number; color?: string };

/** Ignores the phone's font size, so the shared picture looks the same from every phone. */
function InvoiceText({ strong, size = 12, color = theme.text, style, ...props }: InvoiceTextProps) {
  return (
    <AppText
      allowFontScaling={false}
      type={strong ? 'smallStrong' : 'small'}
      color={color}
      {...props}
      style={[{ fontSize: size }, style]}
    />
  );
}
