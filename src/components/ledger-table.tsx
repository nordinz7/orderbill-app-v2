import { Pressable, View } from 'react-native';

import { AppText } from '@/components/ui';
import { Spacing, type Theme } from '@/constants/theme';
import { useFormat } from '@/hooks/use-settings';
import { isUnpriced, signedAmount, type LedgerItem } from '@/lib/ledger';
import { formatAmount } from '@/lib/money';

const COLUMN = { date: 74, quantity: 52, amount: 104 };
const NUMBERS = { textAlign: 'right', fontVariant: ['tabular-nums'] } as const;

export function LedgerHeader({ theme }: { theme: Theme }) {
  const { t } = useFormat();
  const cell = { type: 'smallStrong', color: theme.textSecondary, numberOfLines: 1 } as const;
  return (
    <View
      style={{
        flexDirection: 'row', gap: Spacing.two, paddingHorizontal: Spacing.four,
        paddingVertical: Spacing.two, borderBottomWidth: 1, borderColor: theme.border,
      }}>
      <AppText {...cell} style={{ width: COLUMN.date }}>{t('date')}</AppText>
      <AppText {...cell} style={{ flex: 1 }}>{t('description')}</AppText>
      <AppText {...cell} style={{ width: COLUMN.quantity, textAlign: 'right' }}>{t('qty')}</AppText>
      <AppText {...cell} style={{ width: COLUMN.amount, textAlign: 'right' }}>{t('amount')}</AppText>
    </View>
  );
}

export function LedgerRow({
  item, theme, onPress, onSetPrice,
}: {
  item: LedgerItem;
  theme: Theme;
  onPress: (id: number) => void;
  onSetPrice: (id: number) => void;
}) {
  const { t, date } = useFormat();

  if (item.kind !== 'entry') {
    // Bold on a shaded band, so a running balance is not read as another entry.
    const label = [
      t(item.kind === 'forward' ? 'broughtForward' : 'balance'),
      item.unpriced > 0 && t('notPriced', { n: item.unpriced }),
    ].filter(Boolean).join(' · ');
    return (
      <View
        style={{
          flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.three,
          paddingHorizontal: Spacing.four, paddingVertical: Spacing.two,
          borderBottomWidth: 1, borderColor: theme.border, backgroundColor: theme.background,
        }}>
        <AppText type="smallStrong" color={theme.text} style={{ flexShrink: 1 }}>
          {label}
        </AppText>
        <AppText type="smallStrong" color={theme.text} style={NUMBERS}>
          {formatAmount(item.balance)}
        </AppText>
      </View>
    );
  }

  const { entry } = item;
  const text = { type: 'small', color: theme.text } as const;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={t('edit')}
      onPress={() => onPress(entry.id)}
      style={({ pressed }) => ({
        flexDirection: 'row', alignItems: 'center', gap: Spacing.two,
        minHeight: 52, paddingHorizontal: Spacing.four, paddingVertical: Spacing.two,
        borderBottomWidth: 1, borderColor: theme.border,
        backgroundColor: pressed ? theme.pressed : theme.card,
      })}>
      <AppText {...text} color={theme.textSecondary} style={{ width: COLUMN.date }}>
        {date(entry.date)}
      </AppText>
      <View style={{ flex: 1 }}>
        <AppText {...text}>{entry.description || t(entry.type)}</AppText>
        {!!entry.description && entry.type !== 'order' && (
          <AppText type="small" color={theme.textSecondary}>{t(entry.type)}</AppText>
        )}
      </View>
      <AppText {...text} style={[{ width: COLUMN.quantity }, NUMBERS]}>{entry.quantity ?? ''}</AppText>
      <View style={{ width: COLUMN.amount, alignItems: 'flex-end' }}>
        {!isUnpriced(entry) ? (
          <AppText
            type="smallStrong"
            color={entry.type === 'payment' ? theme.success : theme.text}
            style={NUMBERS}>
            {formatAmount(signedAmount(entry))}
          </AppText>
        ) : (
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => onSetPrice(entry.id)}
            style={({ pressed }) => ({
              paddingHorizontal: Spacing.three, paddingVertical: 6, borderRadius: 16,
              backgroundColor: theme.warningSoft, opacity: pressed ? 0.6 : 1,
            })}>
            <AppText type="smallStrong" color={theme.warning}>{t('setPrice')}</AppText>
          </Pressable>
        )}
      </View>
    </Pressable>
  );
}

/** The last line of the table: what is owed after the entries above it. */
export function LedgerTotal({
  balance, unpriced, theme,
}: { balance: number; unpriced: number; theme: Theme }) {
  const { t } = useFormat();
  const color = balance > 0 ? theme.text : theme.success;
  return (
    <View
      style={{
        paddingHorizontal: Spacing.four, paddingVertical: Spacing.three,
        borderBottomWidth: 1, borderColor: theme.border, backgroundColor: theme.card,
      }}>
      <View
        style={{
          flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between',
          gap: Spacing.three,
        }}>
        <AppText type="strong" color={color} style={{ flexShrink: 1 }}>
          {t(balance > 0 ? 'owes' : balance < 0 ? 'advance' : 'settled')}
        </AppText>
        {balance !== 0 && (
          <AppText selectable type="title" color={color} style={NUMBERS}>
            {formatAmount(Math.abs(balance))}
          </AppText>
        )}
      </View>
      {unpriced > 0 && (
        <AppText type="smallStrong" color={theme.warning} style={{ textAlign: 'right' }}>
          {t('notPriced', { n: unpriced })}
        </AppText>
      )}
    </View>
  );
}
