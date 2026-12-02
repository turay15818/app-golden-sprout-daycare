// Design tokens. Every colour is a light/dark pair; the theme picks one side from the phone's setting.
export type Scheme = 'light' | 'dark'

export const palette = {
  lagoon: '#0F6E73',
  lagoonBright: '#4FC6CA',
  lagoonDeep: '#084A4E',
  lagoonInk: '#073D41',
  sun: '#F2B134',
  sunBright: '#F7C75D',
  onSun: '#1D1706',
  leaf: '#2F8A5B',
  leafBright: '#6FD49A',
  berry: '#B8405E',
  berryBright: '#F28CA3',
  white: '#FFFFFF',
}

const light = {
  bg: '#F5F8F8',
  surface: '#FFFFFF',
  surface2: '#EDF3F2',
  surface3: '#E2EBEA',
  line: '#D9E2E1',
  deep: '#073D41',
  ink: '#17131D',
  muted: '#635B6E',
  faint: '#9B94A5',
  brand: palette.lagoon,
  brandStrong: palette.lagoonDeep,
  brandTint: '#E1F0EF',
  onBrand: palette.white,
  sun: palette.sun,
  sunSoft: '#FDF0D2',
  onSun: palette.onSun,
  peach: '#F8DDD0',
  leaf: palette.leaf,
  leafSoft: '#E0F3E8',
  berry: palette.berry,
  berrySoft: '#F8E1E6',
  overlay: 'rgba(7,61,65,0.55)',
}

const dark: typeof light = {
  bg: '#0A1314',
  surface: '#111D1F',
  surface2: '#182829',
  surface3: '#203436',
  line: '#23383A',
  deep: '#061011',
  ink: '#E9F0F0',
  muted: '#93A5A5',
  faint: '#5F7273',
  brand: palette.lagoonBright,
  brandStrong: '#A6E7E9',
  brandTint: '#143134',
  onBrand: '#052B2D',
  sun: palette.sunBright,
  sunSoft: '#3B2F12',
  onSun: palette.onSun,
  peach: '#2A1F1D',
  leaf: palette.leafBright,
  leafSoft: '#143526',
  berry: palette.berryBright,
  berrySoft: '#3A1C24',
  overlay: 'rgba(0,0,0,0.65)',
}

export const colors = { light, dark }
export type Colors = typeof light
export type ColorName = keyof Colors

export const space = { 0: 0, 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 12: 48 } as const
export const radius = { sm: 12, md: 20, lg: 28, pill: 999 } as const

// Fonts. Roboto Slab files live in assets/fonts (linked via react-native.config.ts); body uses the system font.
export const fonts = {
  display: 'RobotoSlab-Medium',
  displayBold: 'RobotoSlab-Bold',
  displayRegular: 'RobotoSlab-Regular',
} as const

// Type styles mirror iOS Dynamic Type so they scale with the person's text-size setting.
export const type = {
  largeTitle: { fontSize: 34, lineHeight: 40, fontFamily: fonts.display },
  title1: { fontSize: 28, lineHeight: 34, fontFamily: fonts.display },
  title2: { fontSize: 22, lineHeight: 28, fontFamily: fonts.display },
  title3: { fontSize: 20, lineHeight: 25, fontFamily: fonts.display },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600' as const },
  body: { fontSize: 17, lineHeight: 22 },
  callout: { fontSize: 16, lineHeight: 21 },
  subhead: { fontSize: 15, lineHeight: 20 },
  footnote: { fontSize: 13, lineHeight: 18 },
  caption: { fontSize: 12, lineHeight: 16 },
  number: { fontSize: 30, lineHeight: 34, fontFamily: fonts.display, fontVariant: ['tabular-nums'] as const },
} as const
export type TypeStyle = keyof typeof type

export const shadow = {
  float: { shadowColor: '#073D41', shadowOpacity: 0.18, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 8 },
  pop: { shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 4 },
} as const
