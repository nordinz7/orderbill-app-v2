import { useRef, useState } from 'react';
import {
  View, type DimensionValue, type LayoutChangeEvent, type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { IconButton, type IconName } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useFormat } from '@/hooks/use-settings';
import { useTheme } from '@/hooks/use-theme';

/** How far from an end the list must be before the button to that end is offered. */
const FAR = 600;

/** Tracks whether a list is far from its top and its bottom. */
export function useScrollEdges() {
  const metrics = useRef({ offset: 0, content: 0, height: 0 });
  const [far, setFar] = useState({ top: false, bottom: false });

  const update = (values: Partial<typeof metrics.current>) => {
    metrics.current = { ...metrics.current, ...values };
    const { offset, content, height } = metrics.current;
    const top = offset > FAR;
    const bottom = height > 0 && content - height - offset > FAR;
    setFar((previous) =>
      previous.top === top && previous.bottom === bottom ? previous : { top, bottom }
    );
  };

  return {
    far,
    onScroll: ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) =>
      update({
        offset: nativeEvent.contentOffset.y,
        content: nativeEvent.contentSize.height,
        height: nativeEvent.layoutMeasurement.height,
      }),
    onLayout: ({ nativeEvent }: LayoutChangeEvent) => update({ height: nativeEvent.layout.height }),
    /** `atEnd` is for a list that is about to be scrolled to its end, so no button flashes. */
    onContentHeight: (content: number, atEnd = false) =>
      update({
        content,
        ...(atEnd && { offset: Math.max(0, content - metrics.current.height) }),
      }),
  };
}

/** Floats over the bottom right of the nearest positioned parent. */
export function ScrollButtons({
  far, bottom, onTop, onBottom,
}: {
  far: { top: boolean; bottom: boolean };
  bottom: DimensionValue;
  onTop: () => void;
  onBottom: () => void;
}) {
  const { t } = useFormat();
  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute', right: Spacing.four, bottom, marginBottom: Spacing.three,
        gap: Spacing.two,
      }}>
      {far.top && <RoundButton icon="up" label={t('scrollTop')} onPress={onTop} />}
      {far.bottom && <RoundButton icon="bottom" label={t('scrollBottom')} onPress={onBottom} />}
    </View>
  );
}

function RoundButton(props: { icon: IconName; label: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <View
      style={{
        borderRadius: 24, backgroundColor: theme.card, borderWidth: 1, borderColor: theme.border,
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
      }}>
      <IconButton {...props} />
    </View>
  );
}
