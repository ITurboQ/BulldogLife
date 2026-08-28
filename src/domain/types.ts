/**
 * The shapes every layer agrees on.
 *
 * Repositories return these, hooks pass these around, and screens render these. Nothing below the
 * repository line (a SQLite row, a column name) is allowed above it, which is what makes the
 * storage swappable later without touching a screen — see PLAN.md §3.2.
 */

/** The four things you can do for your dog. Order matters: it is the order they appear on Home. */
export const CARE_KINDS = ['feed', 'walk', 'play', 'rest'] as const;
export type CareKind = (typeof CARE_KINDS)[number];

export interface Pet {
  name: string;
  /** One of the coat variants in `src/content/variants.ts`. */
  variant: string;
  /** ISO timestamp. Shown on Profile as the join date. */
  createdAt: string;
  coins: number;
  xp: number;
}

export interface LogEntry {
  id: number;
  kind: CareKind;
  createdAt: string;
  /** Local calendar day, `YYYY-MM-DD`. Stored alongside the timestamp so grouping never has to
   *  re-derive a timezone the entry was written in. */
  day: string;
}

export interface MoodEntry {
  day: string;
  /** 1 to 5, from the heart scale. There is no zero — not logging is not a mood. */
  rating: number;
  createdAt: string;
}

export type ItemCategory = 'clothes' | 'accessories' | 'toys' | 'decor';

/**
 * Where an item sits on the dog. One item per slot, so equipping a second hat takes the first one
 * off rather than stacking two hats in the same pixels.
 */
export type ItemSlot = 'body' | 'head' | 'neck' | 'held' | 'scene';

export interface CatalogItem {
  id: string;
  name: string;
  category: ItemCategory;
  slot: ItemSlot;
  /** Love Coins. Earned only by caring for the dog — nothing in this app can be bought with money. */
  cost: number;
  /** Key into `src/theme/itemPalette.ts`; the catalog holds no colour of its own. */
  swatch: string;
  description: string;
}

export interface ItemState {
  itemId: string;
  owned: boolean;
  favorite: boolean;
  equipped: boolean;
  acquiredAt: string | null;
}

/** A catalog entry joined with what the user has done with it. What the wardrobe actually renders. */
export interface WardrobeItem extends CatalogItem {
  owned: boolean;
  favorite: boolean;
  equipped: boolean;
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  reward: number;
  /** How completion is measured against today's real log. */
  goal:
    | { type: 'care'; kind: CareKind; count: number }
    | { type: 'careAny'; count: number }
    | { type: 'mood' };
}

export interface QuestProgress {
  quest: Quest;
  current: number;
  target: number;
  complete: boolean;
  claimed: boolean;
}
