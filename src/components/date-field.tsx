import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppText } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useFormat } from '@/hooks/use-settings';
import { useTheme } from '@/hooks/use-theme';
import { fromDateString, toDateString } from '@/lib/dates';

/** iOS shows its compact picker in place. Android opens the Material date dialog. */
export function DateField({
  label, value, onChange,
}: { label: string; value: string; onChange: (value: string) => void }) {
  const theme = useTheme();
  const { date } = useFormat();
  const [open, setOpen] = useState(false);
  const isIos = process.env.EXPO_OS === 'ios';

  const picker = (
    <DateTimePicker
      mode="date"
      display={isIos ? 'compact' : 'default'}
      presentation={isIos ? 'inline' : 'dialog'}
      accentColor={theme.tint}
      value={fromDateString(value)}
      onValueChange={(_, selected) => {
        setOpen(false);
        onChange(toDateString(selected));
      }}
      onDismiss={() => setOpen(false)}
    />
  );

  const box = {
    minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    gap: Spacing.two, paddingHorizontal: Spacing.four, backgroundColor: theme.card,
    borderWidth: 1, borderColor: theme.border, borderRadius: Radius.small,
    borderCurve: 'continuous',
  } as const;

  if (isIos) {
    return (
      <View style={box}>
        <AppText type="smallStrong">{label}</AppText>
        {picker}
      </View>
    );
  }
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${date(value, true)}`}
        onPress={() => setOpen(true)}
        style={box}>
        <AppText type="smallStrong">{label}</AppText>
        <AppText color={theme.tint}>{date(value, true)}</AppText>
      </Pressable>
      {open && picker}
    </>
  );
}
