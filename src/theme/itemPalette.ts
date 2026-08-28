/**
 * Colours for the wardrobe and the coat variants.
 *
 * These live in the theme layer for the same reason every other hex does — `tools/audit-motion.js`
 * allows hex literals here and nowhere else. The catalog in `src/content/` refers to a swatch by
 * name, so adding an item is a content change that cannot introduce an off-palette colour.
 *
 * Every swatch is a muted, warm-leaning tone that sits inside the soft romantic palette. Nothing
 * saturated: an item that shouts would break the mood the moment it went on the dog.
 */

/**
 * The mascot's ink: brows, eyes, nose and mouth.
 *
 * Fixed, never themed. These lines are drawn on the dog's own coat, not on the app background, so
 * following `colors.text` into dark mode turned the eyes white and gave the dog a ghost face. It is
 * the same value the app icon's detail colour uses, so the animal reads identically in both.
 */
export const mascotInk = '#3E332B';

export interface Swatch {
  /** The main fill. */
  base: string;
  /** A darker tone for the item's own detail lines and folds. */
  shade: string;
}

export const itemPalette: Record<string, Swatch> = {
  rose: { base: '#E7C9C6', shade: '#C79A96' },
  blush: { base: '#F0D9D3', shade: '#CFAAA2' },
  cream: { base: '#F5EBDD', shade: '#D6C4AC' },
  sand: { base: '#E4D2B8', shade: '#C0A87F' },
  gold: { base: '#D4B98C', shade: '#A98F63' },
  cocoa: { base: '#B79C86', shade: '#8A7160' },
  espresso: { base: '#7A6553', shade: '#54453A' },
  sage: { base: '#B3C0A8', shade: '#8B9A80' },
  fern: { base: '#8DA085', shade: '#6B7C64' },
  mist: { base: '#C2C9CE', shade: '#98A2A9' },
  denim: { base: '#9AA9BC', shade: '#74849A' },
  lavender: { base: '#C4BBD4', shade: '#9B90B0' },
  plum: { base: '#A8879A', shade: '#816578' },
  terracotta: { base: '#D3A183', shade: '#AC7B5D' },
};

/**
 * The six coat variants offered at first run.
 *
 * Original art, drawn from the same geometry as the app icon — no third-party breed illustrations
 * anywhere in this project. `patch` is the marking over one eye that makes each dog recognisable
 * at a glance on the Home screen; `null` means a clean coat.
 */
export interface CoatVariant {
  id: string;
  name: string;
  coat: string;
  muzzle: string;
  patch: string | null;
}

export const coatVariants: readonly CoatVariant[] = [
  { id: 'cream', name: 'Biscuit', coat: '#F3E7D8', muzzle: '#E3D2BC', patch: null },
  { id: 'fawn', name: 'Hazel', coat: '#E3C4A2', muzzle: '#F2DEC6', patch: '#C29A72' },
  { id: 'cocoa', name: 'Truffle', coat: '#B99A7E', muzzle: '#E7D6C2', patch: '#8E7159' },
  { id: 'ash', name: 'Pebble', coat: '#CFC7BE', muzzle: '#EFEAE3', patch: '#A1998F' },
  { id: 'rose', name: 'Peony', coat: '#EBD2CD', muzzle: '#F8ECE9', patch: '#CBA49E' },
  { id: 'ink', name: 'Olive', coat: '#9E9A86', muzzle: '#DCD8C6', patch: '#77735F' },
] as const;
