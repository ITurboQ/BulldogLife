/**
 * Everything you can own, as static content.
 *
 * The catalog is code, not data in the database (PLAN.md §5): only the user's own state is stored,
 * so a later release can add items without a migration, and the shop cannot end up showing an item
 * the app has no drawing for.
 *
 * Prices are tuned against the economy in `src/domain/economy.ts`: a normal day of care pays about
 * 25 coins plus 40 from quests, so the cheapest accessory is roughly one day of looking after your
 * dog and the most expensive is about a week. Nothing here can be bought with money.
 */

import type { CatalogItem, ItemCategory, ItemSlot } from '@/domain/types';

export const CATEGORY_LABEL: Record<ItemCategory, string> = {
  clothes: 'Clothes',
  accessories: 'Accessories',
  toys: 'Toys',
  decor: 'Decor',
};

/** Which part of the drawing an item occupies. One item per slot at a time. */
export const SLOT_LABEL: Record<ItemSlot, string> = {
  body: 'Worn',
  head: 'On the head',
  neck: 'Around the neck',
  held: 'Held',
  scene: 'In the room',
};

export const catalog: readonly CatalogItem[] = [
  // Clothes — the body slot.
  {
    id: 'cloth-cozy-sweater',
    name: 'Cozy Sweater',
    category: 'clothes',
    slot: 'body',
    cost: 60,
    swatch: 'rose',
    description: 'Loose knit, one size too big, exactly right.',
  },
  {
    id: 'cloth-striped-tee',
    name: 'Striped Tee',
    category: 'clothes',
    slot: 'body',
    cost: 45,
    swatch: 'mist',
    description: 'A plain shirt for a dog with nothing to prove.',
  },
  {
    id: 'cloth-denim-jacket',
    name: 'Denim Jacket',
    category: 'clothes',
    slot: 'body',
    cost: 110,
    swatch: 'denim',
    description: 'Softened at the collar from being worn every day.',
  },
  {
    id: 'cloth-rain-coat',
    name: 'Rain Coat',
    category: 'clothes',
    slot: 'body',
    cost: 90,
    swatch: 'fern',
    description: 'For walks that were planned before the weather changed.',
  },
  {
    id: 'cloth-knit-vest',
    name: 'Knit Vest',
    category: 'clothes',
    slot: 'body',
    cost: 75,
    swatch: 'sand',
    description: 'Warm without the sleeves getting in the way of anything.',
  },
  {
    id: 'cloth-linen-shirt',
    name: 'Linen Shirt',
    category: 'clothes',
    slot: 'body',
    cost: 130,
    swatch: 'cream',
    description: 'Creased on purpose. That is the whole look.',
  },

  // Accessories — head and neck.
  {
    id: 'acc-straw-hat',
    name: 'Straw Hat',
    category: 'accessories',
    slot: 'head',
    cost: 55,
    swatch: 'gold',
    description: 'Wide brim, frayed edge, smells faintly of summer.',
  },
  {
    id: 'acc-beret',
    name: 'Beret',
    category: 'accessories',
    slot: 'head',
    cost: 80,
    swatch: 'plum',
    description: 'Worn at an angle that took a surprising amount of thought.',
  },
  {
    id: 'acc-flower-crown',
    name: 'Flower Crown',
    category: 'accessories',
    slot: 'head',
    cost: 120,
    swatch: 'blush',
    description: 'Dried petals, wound onto wire, will last all year.',
  },
  {
    id: 'acc-bow-tie',
    name: 'Bow Tie',
    category: 'accessories',
    slot: 'neck',
    cost: 40,
    swatch: 'terracotta',
    description: 'For occasions, and for Tuesdays that feel like occasions.',
  },
  {
    id: 'acc-bandana',
    name: 'Bandana',
    category: 'accessories',
    slot: 'neck',
    cost: 35,
    swatch: 'sage',
    description: 'Knotted loosely. The default outfit of a good dog.',
  },
  {
    id: 'acc-pearl-collar',
    name: 'Pearl Collar',
    category: 'accessories',
    slot: 'neck',
    cost: 165,
    swatch: 'cream',
    description: 'Quiet, round and slightly too formal. Perfect.',
  },
  {
    id: 'acc-winter-scarf',
    name: 'Winter Scarf',
    category: 'accessories',
    slot: 'neck',
    cost: 70,
    swatch: 'lavender',
    description: 'Long enough to go round twice and still hang down.',
  },

  // Toys — held.
  {
    id: 'toy-tennis-ball',
    name: 'Tennis Ball',
    category: 'toys',
    slot: 'held',
    cost: 25,
    swatch: 'sage',
    description: 'Chewed flat on one side. Irreplaceable.',
  },
  {
    id: 'toy-rope-knot',
    name: 'Rope Knot',
    category: 'toys',
    slot: 'held',
    cost: 40,
    swatch: 'sand',
    description: 'Three knots, two ends, one very serious game.',
  },
  {
    id: 'toy-rubber-bone',
    name: 'Rubber Bone',
    category: 'toys',
    slot: 'held',
    cost: 55,
    swatch: 'blush',
    description: 'Squeaks once, then never again. Nobody knows why.',
  },
  {
    id: 'toy-plush-duck',
    name: 'Plush Duck',
    category: 'toys',
    slot: 'held',
    cost: 85,
    swatch: 'gold',
    description: 'Carried everywhere. Slept on. Occasionally apologised to.',
  },
  {
    id: 'toy-frisbee',
    name: 'Frisbee',
    category: 'toys',
    slot: 'held',
    cost: 65,
    swatch: 'terracotta',
    description: 'Caught more often than thrown, which is the correct ratio.',
  },

  // Decor — the room behind the dog.
  {
    id: 'decor-window-light',
    name: 'Window Light',
    category: 'decor',
    slot: 'scene',
    cost: 95,
    swatch: 'gold',
    description: 'Late afternoon sun, falling in one warm rectangle.',
  },
  {
    id: 'decor-potted-fern',
    name: 'Potted Fern',
    category: 'decor',
    slot: 'scene',
    cost: 70,
    swatch: 'fern',
    description: 'Watered slightly too often, thriving regardless.',
  },
  {
    id: 'decor-woven-rug',
    name: 'Woven Rug',
    category: 'decor',
    slot: 'scene',
    cost: 105,
    swatch: 'cocoa',
    description: 'The warm spot. Every house has exactly one.',
  },
  {
    id: 'decor-fairy-lights',
    name: 'Fairy Lights',
    category: 'decor',
    slot: 'scene',
    cost: 140,
    swatch: 'blush',
    description: 'Up since December. Nobody intends to take them down.',
  },
  {
    id: 'decor-bookshelf',
    name: 'Bookshelf',
    category: 'decor',
    slot: 'scene',
    cost: 150,
    swatch: 'espresso',
    description: 'Half read, half meant to be. Comfortable either way.',
  },
] as const;

const byId = new Map(catalog.map((item) => [item.id, item]));

export function findItem(id: string): CatalogItem | null {
  return byId.get(id) ?? null;
}

/** Every other item competing for the same spot on the dog — what `itemRepository.equip` clears. */
export function slotSiblings(item: CatalogItem): string[] {
  return catalog.filter((other) => other.slot === item.slot && other.id !== item.id).map((o) => o.id);
}
