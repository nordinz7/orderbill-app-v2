import { useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';

import { DateField } from '@/components/date-field';
import { Chip } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useFormat } from '@/hooks/use-settings';
import { ALL_DATES, monthRange, today, type DateRange } from '@/lib/dates';

type Preset = 'all' | 'thisMonth' | 'lastMonth' | 'chooseDates';

const same = (a: DateRange, b: DateRange) => a.from === b.from && a.to === b.to;

function presetOf(range: DateRange): Preset {
  if (same(range, ALL_DATES)) return 'all';
  if (same(range, monthRange(0))) return 'thisMonth';
  if (same(range, monthRange(-1))) return 'lastMonth';
  return 'chooseDates';
}

export function RangeFilter({
  range, onChange, children,
}: { range: DateRange; onChange: (range: DateRange) => void; children?: ReactNode }) {
  const { t } = useFormat();
  const [preset, setPreset] = useState<Preset>(() => presetOf(range));

  const choose = (next: Preset) => {
    setPreset(next);
    if (next === 'all') onChange(ALL_DATES);
    if (next === 'thisMonth') onChange(monthRange(0));
    if (next === 'lastMonth') onChange(monthRange(-1));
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
        {(['all', 'thisMonth', 'lastMonth', 'chooseDates'] as const).map((key) => (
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
