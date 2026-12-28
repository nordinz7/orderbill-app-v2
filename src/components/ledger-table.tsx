import { Pressable, View } from 'react-native';

import { AppText } from '@/components/ui';
import { Spacing, type Theme } from '@/constants/theme';
import { useFormat } from '@/hooks/use-settings';
import { isUnpriced, signedAmount, type LedgerItem } from '@/lib/ledger';
import { formatAmount } from '@/lib/money';

const COLUMN = { date: 58, quantity: 52, amount: 104 };
const NUMBERS = { textAlign: 'right', fontVariant: ['tabular-nums'] } as const;

/** The theme is passed in because invoices are always printed in light colours. */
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
  onPress?: (id: number) => void;
  onSetPrice?: (id: number) => void;
}) {
  const { t, money, date } = useFormat();

  if (item.kind !== 'entry') {
    return (
      <View
        style={{
          flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.three,
          paddingHorizontal: Spacing.four, paddingVertical: Spacing.two,
          backgroundColor: theme.tintSoft,
        }}>
        <AppText type="smallStrong" color={theme.tint} style={{ flexShrink: 1 }}>
          {t(item.kind === 'forward' ? 'broughtForward' : 'balance')}
          {item.unpriced > 0 && ` (${t('notPriced', { n: item.unpriced })})`}
        </AppText>
        <AppText type="smallStrong" color={theme.tint} style={NUMBERS}>{money(item.balance)}</AppText>
      </View>
    );
  }

  const { entry } = item;
  const text = { type: 'small', color: theme.text } as const;
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityHint={onPress ? t('edit') : undefined}
      disabled={!onPress}
      onPress={() => onPress?.(entry.id)}
      style={({ pressed }) => ({
        flexDirection: 'row', alignItems: 'center', gap: Spacing.two,
        minHeight: onPress ? 52 : 36, paddingHorizontal: Spacing.four, paddingVertical: Spacing.two,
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
            color={entry.type === 'payment' ? theme.tint : theme.text}
            style={NUMBERS}>
            {formatAmount(signedAmount(entry))}
          </AppText>
        ) : onSetPrice ? (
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
        ) : (
          <AppText type="small" color={theme.warning}>–</AppText>
        )}
      </View>
    </Pressable>
  );
}
