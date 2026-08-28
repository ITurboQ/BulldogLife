/**
 * The single source of colour, spacing and type in the app.
 *
 * Nothing outside this folder may contain a hex literal — `tools/audit-motion.js` fails the build
 * on one. That rule is what makes the dark theme a real second design rather than an inversion:
 * every dark value below was picked against the warm charcoal ground, not derived from its light
 * twin by flipping a lightness channel.
 *
 * `tools/generate-assets.js` duplicates a handful of these values (it runs on plain Node with no
 * TypeScript loader) and asserts them back against this file, so the icon and the UI cannot drift.
 *
 * See PLAN.md §4.
 */

export type ThemeMode = 'light' | 'dark';

export interface Palette {
  background: string;
  backgroundAlt: string;
  surface: string;
  surfaceAlt: string;
  surfaceSunken: string;
  text: string;
  textMuted: string;
  textFaint: string;
  border: string;
  borderStrong: string;
  /** The heart fill, and the app's primary accent. */
  accent: string;
  accentSoft: string;
  /** Readable-on-background version of the accent, for text and icons. */
  accentDeep: string;
  brown: string;
  brownSoft: string;
  brownDeep: string;
  gold: string;
  goldDeep: string;
  success: string;
  danger: string;
  /** Label colour on top of an accent-filled heart. */
  onAccent: string;
  shadow: string;
  overlay: string;
  /** One colour per care action. Used by the bar chart, the buttons and the stat rows. */
  feed: string;
  walk: string;
  play: string;
  rest: string;
}

/**
 * Soft romantic minimalism: warm white ground, cream surfaces, powder pink and muted brown, gold
 * used sparingly. Nothing saturated, nothing cold.
 */
const light: Palette = {
  background: '#FBF7F2',
  backgroundAlt: '#F6EFE6',
  surface: '#FFFDFA',
  surfaceAlt: '#F5EBDD',
  surfaceSunken: '#EFE1CE',
  text: '#3E332B',
  textMuted: '#8A7C6E',
  textFaint: '#A99B8C',
  border: '#EADFD0',
  borderStrong: '#DCC9B4',
  accent: '#E7C9C6',
  accentSoft: '#F6E7E5',
  accentDeep: '#A9655F',
  brown: '#B79C86',
  brownSoft: '#EFE4D8',
  brownDeep: '#7A6553',
  gold: '#D4B98C',
  goldDeep: '#94764A',
  success: '#5F7E5C',
  danger: '#A85B54',
  onAccent: '#3E332B',
  shadow: '#7A6553',
  overlay: '#3E332B',
  feed: '#C98A63',
  walk: '#7E9377',
  play: '#C97F92',
  rest: '#8C86A8',
};

/**
 * Warm charcoal, not black. The beige and gold are lifted in saturation because a desaturated warm
 * tone at low brightness reads as grey, and grey is the one thing this palette must never be.
 */
const dark: Palette = {
  background: '#1D1815',
  backgroundAlt: '#241E1A',
  surface: '#2A231E',
  surfaceAlt: '#332B24',
  surfaceSunken: '#181310',
  text: '#F3EAE0',
  textMuted: '#B6A594',
  textFaint: '#8A7A6B',
  border: '#3B322A',
  borderStrong: '#514438',
  accent: '#D6A9A4',
  accentSoft: '#3A2C2A',
  accentDeep: '#E7C0BB',
  brown: '#C0A48D',
  brownSoft: '#3A3129',
  brownDeep: '#D8C4AE',
  gold: '#E0C79A',
  goldDeep: '#F0DDBB',
  success: '#8CAF88',
  danger: '#D98A82',
  onAccent: '#241E1A',
  shadow: '#000000',
  overlay: '#100C0A',
  feed: '#DDA47D',
  walk: '#9BB093',
  play: '#DE9AAC',
  rest: '#A9A2C4',
};

export const palettes: Record<ThemeMode, Palette> = { light, dark };

/** 4 pt rhythm. Every margin and padding in the app is one of these. */
export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 44,
} as const;

export const radius = {
  sm: 10,
  md: 16,
  lg: 20,
  xl: 24,
  pill: 999,
} as const;

export const fonts = {
  display: 'Fraunces-SemiBold',
  displayBold: 'Fraunces-Bold',
  regular: 'Nunito-Regular',
  medium: 'Nunito-Medium',
  semibold: 'Nunito-SemiBold',
  bold: 'Nunito-Bold',
} as const;

/**
 * Fraunces carries the headings, Nunito everything else.
 *
 * Line heights are generous on purpose — the palette is low contrast by design, so cramped text
 * would be the first thing to become unreadable on a warm cream card.
 */
export const type = {
  display: { fontFamily: fonts.displayBold, fontSize: 32, lineHeight: 40 },
  h1: { fontFamily: fonts.display, fontSize: 25, lineHeight: 32 },
  h2: { fontFamily: fonts.display, fontSize: 20, lineHeight: 27 },
  h3: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 23 },
  stat: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 34 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 23 },
  bodyStrong: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 23 },
  small: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19 },
  smallStrong: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 19 },
  label: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 15, letterSpacing: 1 },
  button: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20 },
} as const;

/**
 * Timing only. Springs are banned; see PLAN.md §2.5.
 *
 * `breath` is the idle bulldog's cycle — long enough that it reads as breathing rather than as a
 * pulse, which is the difference between calm and nervous.
 */
export const duration = {
  fast: 140,
  base: 220,
  slow: 340,
  count: 800,
  breath: 2600,
} as const;

/** Above this width the layout stops being a phone layout. */
export const TABLET_BREAKPOINT = 700;
export const CONTENT_MAX_WIDTH = 640;
