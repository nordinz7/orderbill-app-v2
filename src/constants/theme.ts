import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#14201B',
    textSecondary: '#5A6762',
    background: '#F4F6F4',
    card: '#FFFFFF',
    pressed: '#E7ECE8',
    border: '#D9E0DB',
    tint: '#0B6B4C',
    onTint: '#FFFFFF',
    tintSoft: '#DFF0E8',
    warning: '#8A5200',
    warningSoft: '#FCEFD8',
    danger: '#B3261E',
  },
  dark: {
    text: '#EDF2EF',
    textSecondary: '#A3B0AA',
    background: '#0E1311',
    card: '#19201D',
    pressed: '#262F2B',
    border: '#303A35',
    tint: '#5CC79B',
    onTint: '#06281B',
    tintSoft: '#17382B',
    warning: '#F2BC6B',
    warningSoft: '#3A2B12',
    danger: '#FF8A80',
  },
} as const;

export type Theme = Record<keyof typeof Colors.light, string>;

export const Spacing = { one: 4, two: 8, three: 12, four: 16, five: 24, six: 32 } as const;
export const Radius = { small: 10, medium: 14 } as const;
/** Smallest comfortable touch target. */
export const Touch = 48;
export const MaxContentWidth = 640;
export const SheetPresentation = Platform.select({ ios: 'modal', default: 'card' } as const);
