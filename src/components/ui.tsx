import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { PropsWithChildren, ReactNode } from 'react';
import {
  ActivityIndicator, Pressable, Text, TextInput, View,
  type PressableProps, type TextInputProps, type TextProps,
} from 'react-native';

import { Radius, Spacing, Touch } from '@/constants/theme';
import { useFormat } from '@/hooks/use-settings';
import { useTheme } from '@/hooks/use-theme';

const TEXT = {
  body: { fontSize: 17 },
  strong: { fontSize: 17, fontWeight: '600' },
  small: { fontSize: 14 },
  smallStrong: { fontSize: 14, fontWeight: '600' },
  title: { fontSize: 22, fontWeight: '700' },
} as const;

export function AppText({
  type = 'body', color, style, ...props
}: TextProps & { type?: keyof typeof TEXT; color?: string }) {
  const theme = useTheme();
  return <Text {...props} style={[TEXT[type], { color: color ?? theme.text }, style]} />;
}

const ICONS = {
  add: { ios: 'plus', android: 'add' },
  edit: { ios: 'pencil', android: 'edit' },
  delete: { ios: 'trash', android: 'delete' },
  share: { ios: 'square.and.arrow.up', android: 'share' },
  info: { ios: 'info.circle', android: 'info' },
  up: { ios: 'arrow.up', android: 'arrow_upward' },
  bottom: { ios: 'arrow.down', android: 'arrow_downward' },
  down: { ios: 'chevron.down', android: 'keyboard_arrow_down' },
  next: { ios: 'chevron.right', android: 'chevron_right' },
  people: { ios: 'person.2', android: 'group' },
  receipt: { ios: 'list.bullet.rectangle', android: 'receipt_long' },
  search: { ios: 'magnifyingglass', android: 'search' },
  checked: { ios: 'checkmark.circle.fill', android: 'check_circle' },
  unchecked: { ios: 'circle', android: 'radio_button_unchecked' },
  warning: { ios: 'exclamationmark.triangle', android: 'warning' },
  company: { ios: 'building.2', android: 'store' },
  description: { ios: 'text.alignleft', android: 'notes' },
  reports: { ios: 'chart.bar', android: 'bar_chart' },
  backup: { ios: 'square.and.arrow.down', android: 'save' },
  restore: { ios: 'clock.arrow.circlepath', android: 'settings_backup_restore' },
  undo: { ios: 'arrow.uturn.backward', android: 'undo' },
  import: { ios: 'person.crop.circle.badge.plus', android: 'person_add' },
  language: { ios: 'globe', android: 'language' },
  appearance: { ios: 'circle.lefthalf.filled', android: 'contrast' },
  system: { ios: 'iphone', android: 'smartphone' },
  light: { ios: 'sun.max', android: 'light_mode' },
  dark: { ios: 'moon', android: 'dark_mode' },
  developer: { ios: 'hammer', android: 'build' },
  sample: { ios: 'tray.and.arrow.down', android: 'dataset' },
  clean: { ios: 'sparkles', android: 'cleaning_services' },
} satisfies Record<string, SymbolViewProps['name']>;

export type IconName = keyof typeof ICONS;

export function Icon({ name, color, size = 22 }: { name: IconName; color?: string; size?: number }) {
  const theme = useTheme();
  return <SymbolView name={ICONS[name]} size={size} tintColor={color ?? theme.tint} />;
}

export function IconButton({
  icon, label, color, ...props
}: Omit<PressableProps, 'style' | 'children'> & { icon: IconName; label: string; color?: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      {...props}
      style={({ pressed }) => ({
        width: 44, height: 44, alignItems: 'center', justifyContent: 'center',
        opacity: pressed ? 0.5 : 1,
      })}>
      <Icon name={icon} color={color} />
    </Pressable>
  );
}

export function Button({
  title, icon, variant = 'primary', busy, disabled, grow, ...props
}: Omit<PressableProps, 'style' | 'children'> & {
  title: string;
  icon?: IconName;
  variant?: 'primary' | 'soft' | 'success' | 'danger';
  busy?: boolean;
  grow?: boolean;
}) {
  const theme = useTheme();
  const [color, background] = {
    primary: [theme.onTint, theme.tint],
    soft: [theme.tint, theme.tintSoft],
    success: [theme.success, theme.successSoft],
    danger: [theme.danger, theme.dangerSoft],
  }[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!(disabled || busy), busy }}
      disabled={disabled || busy}
      {...props}
      style={({ pressed }) => ({
        flex: grow ? 1 : undefined,
        minHeight: Touch, flexDirection: 'row', gap: Spacing.two,
        alignItems: 'center', justifyContent: 'center',
        paddingHorizontal: Spacing.four, paddingVertical: Spacing.two,
        borderRadius: Radius.medium, borderCurve: 'continuous',
        backgroundColor: background, opacity: pressed || disabled ? 0.6 : 1,
      })}>
      {busy ? (
        <ActivityIndicator color={color} />
      ) : (
        <>
          {icon && <Icon name={icon} color={color} size={20} />}
          <AppText type="strong" color={color} style={{ flexShrink: 1, textAlign: 'center' }}>
            {title}
          </AppText>
        </>
      )}
    </Pressable>
  );
}

/** With an icon, only the icon is shown and the title is read by screen readers. */
export function Chip({
  title, icon, selected, onPress, warning,
}: {
  title: string;
  icon?: IconName;
  selected: boolean;
  onPress: () => void;
  warning?: boolean;
}) {
  const theme = useTheme();
  const accent = warning ? theme.warning : theme.tint;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ selected }}
      onPress={onPress}
      hitSlop={{ top: 4, bottom: 4 }}
      style={({ pressed }) => ({
        minHeight: 40, justifyContent: 'center', paddingHorizontal: Spacing.four,
        borderRadius: 20, borderWidth: 1, opacity: pressed ? 0.6 : 1,
        borderColor: selected ? accent : theme.border,
        backgroundColor: selected ? (warning ? theme.warningSoft : theme.tintSoft) : theme.card,
      })}>
      {icon ? (
        <Icon name={icon} size={20} color={selected || warning ? accent : theme.text} />
      ) : (
        <AppText type="smallStrong" color={selected || warning ? accent : theme.text}>
          {title}
        </AppText>
      )}
    </Pressable>
  );
}

export function Card({ children }: PropsWithChildren) {
  const theme = useTheme();
  return (
    <View
      style={{
        backgroundColor: theme.card, borderRadius: Radius.medium, borderCurve: 'continuous',
        borderWidth: 1, borderColor: theme.border, overflow: 'hidden',
      }}>
      {children}
    </View>
  );
}

export function Divider() {
  return <View style={{ height: 1, backgroundColor: useTheme().border }} />;
}

/**
 * A label on the left with a value, or a tappable row when onPress is given.
 * An `action` runs something here, so it is tinted and has no arrow to another screen.
 */
export function Row({
  icon, label, hint, hintColor, value, valueColor, onPress, action, destructive, disabled,
}: {
  icon?: IconName;
  label: string;
  hint?: string;
  hintColor?: string;
  value?: string;
  valueColor?: string;
  onPress?: () => void;
  action?: boolean;
  destructive?: boolean;
  disabled?: boolean;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress || disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: Spacing.three,
        paddingHorizontal: Spacing.four, paddingVertical: Spacing.three,
        backgroundColor: pressed ? theme.pressed : undefined, opacity: disabled ? 0.5 : 1,
      })}>
      {icon && <Icon name={icon} />}
      <View style={{ flex: 1, gap: 2 }}>
        <AppText color={destructive ? theme.danger : action ? theme.tint : undefined}>{label}</AppText>
        {!!hint && <AppText type="small" color={hintColor ?? theme.textSecondary}>{hint}</AppText>}
      </View>
      {value !== undefined && (
        <AppText
          selectable
          type="strong"
          color={valueColor}
          style={{ flexShrink: 1, textAlign: 'right', fontVariant: ['tabular-nums'] }}>
          {value}
        </AppText>
      )}
      {onPress && !action && !destructive && <Icon name="next" size={14} color={theme.textSecondary} />}
    </Pressable>
  );
}

export function Field({
  label, hint, error, optional, multiline, leading, ...props
}: TextInputProps & {
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  leading?: ReactNode;
}) {
  const theme = useTheme();
  const { t } = useFormat();
  return (
    <View style={{ gap: Spacing.two }}>
      <AppText type="smallStrong">
        {label}
        {optional && (
          <AppText type="small" color={theme.textSecondary}>{`  ${t('optional')}`}</AppText>
        )}
      </AppText>
      <View style={{ flexDirection: 'row', gap: Spacing.two }}>
        {leading}
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={theme.textSecondary}
          selectionColor={theme.tint}
          multiline={multiline}
          {...props}
          style={{
            flex: 1, minHeight: multiline ? 88 : 52, paddingHorizontal: Spacing.four,
            paddingVertical: Spacing.three, fontSize: 18, color: theme.text,
            textAlignVertical: multiline ? 'top' : 'center',
            backgroundColor: theme.card, borderWidth: 1,
            borderColor: error ? theme.danger : theme.border,
            borderRadius: Radius.small, borderCurve: 'continuous',
          }}
        />
      </View>
      {!!(error || hint) && (
        <AppText
          type="small"
          accessibilityLiveRegion={error ? 'polite' : 'none'}
          color={error ? theme.danger : theme.textSecondary}>
          {error ?? hint}
        </AppText>
      )}
    </View>
  );
}

export function EmptyState({
  icon, title, hint, children,
}: { icon: IconName; title: string; hint?: string; children?: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: Spacing.three, padding: Spacing.six }}>
      <Icon name={icon} size={40} color={theme.textSecondary} />
      <AppText type="strong" style={{ textAlign: 'center' }}>{title}</AppText>
      {!!hint && (
        <AppText color={theme.textSecondary} style={{ textAlign: 'center' }}>{hint}</AppText>
      )}
      {children}
    </View>
  );
}

/** What to show before the first read finishes, or when it fails. */
export function LoadState({ error }: { error?: unknown }) {
  const { t } = useFormat();
  if (error) return <EmptyState icon="warning" title={t('errorTitle')} />;
  return <ActivityIndicator style={{ padding: Spacing.six }} />;
}
