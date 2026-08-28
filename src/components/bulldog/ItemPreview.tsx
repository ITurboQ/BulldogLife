/**
 * A wardrobe thumbnail.
 *
 * Rather than drawing every item a second time at tile size, this renders the *same* outfit layer
 * the dog wears and crops to the part of the dog that item occupies. A hat preview is literally the
 * hat that will appear on the head — there is no second drawing to fall out of sync with the first.
 *
 * Twenty-three of these on screen at once is twenty-three small SVGs of a handful of shapes each,
 * which is cheaper than one photograph would have been.
 */

import React from 'react';
import Svg, { G } from 'react-native-svg';

import type { ItemSlot, WardrobeItem } from '@/domain/types';

import { BodyLayer, HeadLayer, HeldLayer, NeckLayer, SceneLayer } from './outfits';

interface Crop {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * The region of the dog each slot occupies, in the mascot's 200x200 coordinates.
 *
 * These are tight boxes around the artwork, not generous ones: the SVG scales the crop to fill the
 * thumbnail, so a loose box does not add padding — it shrinks the item.
 */
const SLOT_CROP: Record<ItemSlot, Crop> = {
  head: { x: 34, y: 14, width: 132, height: 66 },
  neck: { x: 56, y: 96, width: 88, height: 62 },
  body: { x: 44, y: 100, width: 112, height: 80 },
  held: { x: 126, y: 146, width: 64, height: 52 },
  scene: { x: 4, y: 8, width: 192, height: 192 },
};

/**
 * Scene items sit in different corners of the room, so one shared crop cannot bound them all.
 * Each gets a box around its own artwork.
 */
const ITEM_CROP: Record<string, Crop> = {
  'decor-window-light': { x: 112, y: 10, width: 78, height: 98 },
  'decor-potted-fern': { x: 14, y: 90, width: 48, height: 94 },
  'decor-woven-rug': { x: 16, y: 158, width: 168, height: 44 },
  'decor-fairy-lights': { x: 4, y: 2, width: 192, height: 60 },
  'decor-bookshelf': { x: 136, y: 18, width: 60, height: 88 },
};

export interface ItemPreviewProps {
  item: WardrobeItem;
  width: number;
  /** Defaults to a landscape box — most items are wider than they are tall. */
  height?: number;
}

export function ItemPreview({ item, width, height }: ItemPreviewProps): React.ReactElement {
  const crop = ITEM_CROP[item.id] ?? SLOT_CROP[item.slot];

  /*
   * The crop is applied as a translate, not as a viewBox origin.
   *
   * A `viewBox` with a large min-x drew nothing on Android: the bookshelf and the window light,
   * the only two items living past x=110, came back as empty tiles while every item nearer the
   * origin rendered. Moving the artwork to 0,0 and leaving the viewBox at the origin sidesteps the
   * problem entirely, and is exactly as accurate.
   */
  return (
    <Svg
      width={width}
      height={height ?? width * 0.62}
      viewBox={`0 0 ${crop.width} ${crop.height}`}
    >
      <G transform={`translate(${-crop.x}, ${-crop.y})`}>
        {item.slot === 'head' && <HeadLayer item={item} />}
        {item.slot === 'neck' && <NeckLayer item={item} />}
        {item.slot === 'body' && <BodyLayer item={item} />}
        {item.slot === 'held' && <HeldLayer item={item} />}
        {item.slot === 'scene' && <SceneLayer item={item} />}
      </G>
    </Svg>
  );
}
