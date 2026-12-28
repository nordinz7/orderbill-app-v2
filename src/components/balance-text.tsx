import { View } from 'react-native';

import { AppText } from '@/components/ui';
import { useFormat } from '@/hooks/use-settings';
import { useTheme } from '@/hooks/use-theme';
import { formatAmount } from '@/lib/money';

/** "Owes RM 50.00", "Advance RM 20.00" or "Nothing owed", plus the orders not priced. */
export function BalanceText({
  balance, unpriced, large,
}: { balance: number; unpriced: number; large?: boolean }) {
  const theme = useTheme();
  const { t } = useFormat();
  const label = balance > 0 ? t('owes') : balance < 0 ? t('advance') : t('settled');
  return (
    <View style={{ alignItems: large ? 'flex-start' : 'flex-end' }}>
      <AppText type="small" color={balance > 0 ? theme.textSecondary : theme.success}>{label}</AppText>
      {balance !== 0 && (
        <AppText
          selectable={large}
          type={large ? 'title' : 'strong'}
          color={balance < 0 ? theme.success : theme.text}
          style={{ fontVariant: ['tabular-nums'] }}>
          {formatAmount(Math.abs(balance))}
        </AppText>
      )}
      {unpriced > 0 && (
        <AppText type="smallStrong" color={theme.warning}>{t('notPriced', { n: unpriced })}</AppText>
      )}
    </View>
  );
}
