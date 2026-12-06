/**
 * Design tokens for "Korzenie". Every colour, font, size and spacing value
 * used by the UI lives here, so the visual language stays in one place.
 * Direction: family archive / card index. Light, paper-like, flat.
 */

export const colors = {
  background: '#F4F1EA',
  surface: '#FFFFFF',
  ink: '#1D1B18',
  inkSecondary: '#68625A',
  line: '#D6D0C4',
  avatar: '#EAE6DD',
  accent: '#B53A24',
  /** Secondary text on an ink-filled (selected) surface. */
  inkMuted: '#C9C3B8',
  onInk: '#FFFFFF',
} as const;

export const fonts = {
  serif: 'InstrumentSerif_400Regular',
  serifItalic: 'InstrumentSerif_400Regular_Italic',
  mono: 'IBMPlexMono_400Regular',
  monoMedium: 'IBMPlexMono_500Medium',
  sans: 'SchibstedGrotesk_400Regular',
  sansMedium: 'SchibstedGrotesk_500Medium',
  sansSemiBold: 'SchibstedGrotesk_600SemiBold',
} as const;

/** Mono labels: 11px, uppercase, letter spacing 0.12em. */
const LABEL_SIZE = 11;
export const label = {
  fontSize: LABEL_SIZE,
  letterSpacing: LABEL_SIZE * 0.12,
} as const;

export const fontSize = {
  label: LABEL_SIZE,
  small: 13,
  body: 15,
  input: 22,
  cardName: 19,
  panelName: 27,
  formTitle: 42,
  familyName: 48,
  profileName: 50,
} as const;

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  card: 6,
  button: 8,
} as const;

export const borderWidth = 1;

/** Minimum touch target (WCAG / platform guidelines). */
export const touchTarget = 44;

export const iconStroke = 1.8;
export const iconSize = 20;

export const sizes = {
  treeCard: { width: 170, height: 68 },
  treeCardPortrait: 42,
  grandparentPortrait: 50,
  panelPortrait: 56,
  relativePortrait: 36,
  addButton: 52,
  squareButton: 44,
} as const;

export const theme = {
  colors,
  fonts,
  label,
  fontSize,
  spacing,
  radius,
  borderWidth,
  touchTarget,
  iconStroke,
  iconSize,
  sizes,
} as const;

export type Theme = typeof theme;
