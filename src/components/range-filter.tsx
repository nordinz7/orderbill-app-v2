import { useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';

import { DateField } from '@/components/date-field';
import { Chip } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useFormat } from '@/hooks/use-settings';
import { ALL_DATES, monthRange, since, today, type DateRange } from '@/lib/dates';

const PRESETS = ['sinceLastPayment', 'thisMonth', 'chooseDates'] as const;
type Preset = (typeof PRESETS)[number];

const same = (a: DateRange, b: DateRange) => a.from === b.from && a.to === b.to;

function presetOf(range: DateRange, lastPayment: string | null): Preset | null {
  if (lastPayment && same(range, since(lastPayment))) return 'sinceLastPayment';
  if (same(range, monthRange(0))) return 'thisMonth';
  return range.from && range.to ? 'chooseDates' : null;
}

/**
 * Offers "Since last payment" only when given the date of one. Tapping the selected filter again
 * goes back to that, or to all dates without one.
 */
export function RangeFilter({
  range, onChange, lastPayment = null, children,
}: {
  range: DateRange;
  onChange: (range: DateRange) => void;
  lastPayment?: string | null;
  children?: ReactNode;
}) {
  const { t } = useFormat();
  // Keeps the date fields open while the chosen dates happen to match another filter.
  const [choosing, setChoosing] = useState(false);
  const preset = choosing ? 'chooseDates' : presetOf(range, lastPayment);

  const choose = (key: Preset) => {
    const next = key === preset ? 'sinceLastPayment' : key;
    setChoosing(next === 'chooseDates');
    if (next === 'sinceLastPayment') onChange(lastPayment ? since(lastPayment) : ALL_DATES);
    if (next === 'thisMonth') onChange(monthRange(0));
    if (next === 'chooseDates') {
      onChange({ from: range.from ?? monthRange(0).from, to: range.to ?? today() });
    }
  };

  return (
    <View style={{ gap: Spacing.two, paddingVertical: Spacing.two }}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: Spacing.two, paddingHorizontal: Spacing.four }}>
        {children}
        {PRESETS.filter((key) => key !== 'sinceLastPayment' || lastPayment).map((key) => (
          <Chip key={key} title={t(key)} selected={preset === key} onPress={() => choose(key)} />
        ))}
      </ScrollView>
      {preset === 'chooseDates' && range.from && range.to && (
        <View style={{ gap: Spacing.two, paddingHorizontal: Spacing.four }}>
          <DateField
            label={t('from')}
            value={range.from}
            onChange={(from) => onChange({ from, to: range.to! < from ? from : range.to })}
          />
          <DateField
            label={t('to')}
            value={range.to}
            onChange={(to) => onChange({ from: range.from! > to ? to : range.from, to })}
          />
        </View>
      )}
    </View>
  );
}
