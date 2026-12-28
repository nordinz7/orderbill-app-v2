import { Platform } from 'react-native';

/**
 * Each colour has one job: tint for actions, success for money received,
 * warning for things to finish, danger for deleting.
 */
export const Colors = {
  light: {
    text: '#162033',
    textSecondary: '#566175',
    background: '#F3F5F9',
    card: '#FFFFFF',
    pressed: '#E6EBF3',
    border: '#DAE0EA',
    tint: '#1D5BC9',
    onTint: '#FFFFFF',
    tintSoft: '#E2EBFC',
    success: '#0B6B4C',
    successSoft: '#DDF1E8',
    warning: '#8A5200',
    warningSoft: '#FCEFD8',
    danger: '#B3261E',
    dangerSoft: '#FBE7E5',
  },
  dark: {
    text: '#EDF1F7',
    textSecondary: '#A2ADBD',
    background: '#0E1218',
    card: '#181E27',
    pressed: '#252D39',
    border: '#2F3846',
    tint: '#8AB4FF',
    onTint: '#0A2350',
    tintSoft: '#1B2F52',
    success: '#5CC79B',
    successSoft: '#17382B',
    warning: '#F2BC6B',
    warningSoft: '#3A2B12',
    danger: '#FF8A80',
    dangerSoft: '#3D1F1D',
  },
} as const;

export type Theme = Record<keyof typeof Colors.light, string>;

export const Spacing = { one: 4, two: 8, three: 12, four: 16, five: 24, six: 32 } as const;
export const Radius = { small: 10, medium: 14 } as const;
/** Smallest comfortable touch target. */
export const Touch = 48;
export const MaxContentWidth = 640;
export const SheetPresentation = Platform.select({ ios: 'modal', default: 'card' } as const);
