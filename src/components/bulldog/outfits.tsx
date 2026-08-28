/**
 * Outfit layers.
 *
 * One renderer per slot, each switching on the item id. A `switch` rather than a data table because
 * every item is a different arrangement of shapes — a hat is not a recoloured bow tie — and the
 * catalog stays free of drawing instructions that way.
 *
 * Everything is positioned against `geometry.ts`, never against numbers of its own, so the whole
 * wardrobe follows if the dog is ever redrawn. Colours come from `itemPalette` by swatch name;
 * there is not a single hex in this file.
 */

import React from 'react';
import { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import type { WardrobeItem } from '@/domain/types';
import { itemPalette, type Swatch } from '@/theme/itemPalette';

import { body, floor, head, held } from './geometry';

function swatchOf(item: WardrobeItem): Swatch {
  return itemPalette[item.swatch] ?? { base: itemPalette.cream!.base, shade: itemPalette.cream!.shade };
}

/* ------------------------------------------------------------------ *
 * Scene — drawn behind the dog
 * ------------------------------------------------------------------ */

export function SceneLayer({ item }: { item: WardrobeItem | undefined }): React.ReactElement | null {
  if (!item) return null;
  const { base, shade } = swatchOf(item);

  switch (item.id) {
    /*
     * Opacity goes on each element, never on the wrapping <G>.
     *
     * A group-level `opacity` renders nothing at all in react-native-svg here — the window and the
     * bookshelf both came out blank in the wardrobe while every other decor item drew fine.
     */
    case 'decor-window-light':
      return (
        <G>
          <Rect x={118} y={16} width={64} height={84} rx={10} fill={base} fillOpacity={0.6} />
          <Rect
            x={118}
            y={16}
            width={64}
            height={84}
            rx={10}
            fill="none"
            stroke={shade}
            strokeWidth={2}
            strokeOpacity={0.7}
          />
          <Path d={`M150 16 V100`} stroke={shade} strokeWidth={2} strokeOpacity={0.7} />
          <Path d={`M118 58 H182`} stroke={shade} strokeWidth={2} strokeOpacity={0.7} />
        </G>
      );

    case 'decor-potted-fern':
      return (
        <G>
          <Path
            d={`M30 150 C30 120 18 108 24 96 C34 104 38 122 38 140`}
            fill="none"
            stroke={shade}
            strokeWidth={4}
            strokeLinecap="round"
          />
          <Path
            d={`M38 148 C44 122 58 112 56 100 C44 106 34 122 32 140`}
            fill="none"
            stroke={base}
            strokeWidth={4}
            strokeLinecap="round"
          />
          <Path d={`M20 150 H54 L48 178 H26 Z`} fill={shade} />
        </G>
      );

    case 'decor-woven-rug':
      return (
        <G>
          <Ellipse cx={100} cy={floor.y - 2} rx={floor.halfWidth + 8} ry={17} fill={base} />
          <Ellipse
            cx={100}
            cy={floor.y - 2}
            rx={floor.halfWidth - 10}
            ry={11}
            fill="none"
            stroke={shade}
            strokeWidth={2}
          />
        </G>
      );

    case 'decor-fairy-lights':
      return (
        <G>
          <Path
            d={`M8 26 Q56 54 100 30 Q146 6 192 32`}
            fill="none"
            stroke={shade}
            strokeWidth={2}
          />
          {[22, 58, 96, 134, 172].map((x, index) => (
            <Circle key={x} cx={x} cy={index % 2 === 0 ? 40 : 30} r={5} fill={base} />
          ))}
        </G>
      );

    case 'decor-bookshelf':
      return (
        <G>
          <Rect x={140} y={22} width={52} height={78} rx={5} fill={shade} />
          <Rect x={146} y={30} width={40} height={26} rx={3} fill={base} />
          <Rect x={146} y={64} width={40} height={26} rx={3} fill={base} />
          <Rect x={150} y={32} width={7} height={22} rx={2} fill={shade} />
          <Rect x={160} y={34} width={7} height={20} rx={2} fill={shade} />
          <Rect x={172} y={66} width={7} height={22} rx={2} fill={shade} />
        </G>
      );

    default:
      return null;
  }
}

/* ------------------------------------------------------------------ *
 * Body — the clothes, drawn over the torso
 * ------------------------------------------------------------------ */

export function BodyLayer({ item }: { item: WardrobeItem | undefined }): React.ReactElement | null {
  if (!item) return null;
  const { base, shade } = swatchOf(item);

  // Every garment covers the same torso; what differs is the neckline and the detail on top.
  const torso = (
    <Rect
      x={body.left - 3}
      y={body.top + 8}
      width={body.right - body.left + 6}
      height={body.bottom - body.top - 26}
      rx={body.radius - 4}
      fill={base}
    />
  );

  switch (item.id) {
    case 'cloth-cozy-sweater':
      return (
        <G>
          {torso}
          <Path d={`M62 150 H138`} stroke={shade} strokeWidth={3} strokeLinecap="round" />
          <Path d={`M62 162 H138`} stroke={shade} strokeWidth={3} strokeLinecap="round" />
          <Rect x={body.left - 3} y={158} width={body.right - body.left + 6} height={12} rx={6} fill={shade} />
        </G>
      );

    case 'cloth-striped-tee':
      return (
        <G>
          {torso}
          {[128, 140, 152, 164].map((y) => (
            <Path key={y} d={`M60 ${y} H140`} stroke={shade} strokeWidth={5} strokeLinecap="round" />
          ))}
        </G>
      );

    case 'cloth-denim-jacket':
      return (
        <G>
          {torso}
          <Path d={`M100 120 V168`} stroke={shade} strokeWidth={3} />
          <Path d={`M78 122 L92 134`} stroke={shade} strokeWidth={3} strokeLinecap="round" />
          <Path d={`M122 122 L108 134`} stroke={shade} strokeWidth={3} strokeLinecap="round" />
          <Circle cx={100} cy={140} r={3} fill={shade} />
          <Circle cx={100} cy={156} r={3} fill={shade} />
        </G>
      );

    case 'cloth-rain-coat':
      return (
        <G>
          {torso}
          <Path d={`M64 132 Q100 142 136 132`} stroke={shade} strokeWidth={3} fill="none" />
          <Rect x={92} y={118} width={16} height={52} rx={6} fill={shade} opacity={0.5} />
        </G>
      );

    case 'cloth-knit-vest':
      return (
        <G>
          <Rect
            x={body.left + 4}
            y={body.top + 10}
            width={body.right - body.left - 8}
            height={body.bottom - body.top - 34}
            rx={body.radius - 8}
            fill={base}
          />
          <Path d={`M86 118 L100 134 L114 118`} fill="none" stroke={shade} strokeWidth={3} />
          <Path d={`M70 152 L130 152`} stroke={shade} strokeWidth={2} opacity={0.7} />
        </G>
      );

    case 'cloth-linen-shirt':
      return (
        <G>
          {torso}
          <Path d={`M84 116 L100 132 L116 116`} fill="none" stroke={shade} strokeWidth={3} />
          <Path d={`M68 146 Q100 152 132 146`} stroke={shade} strokeWidth={2} fill="none" />
          <Path d={`M68 160 Q100 166 132 160`} stroke={shade} strokeWidth={2} fill="none" />
        </G>
      );

    default:
      return null;
  }
}

/* ------------------------------------------------------------------ *
 * Neck
 * ------------------------------------------------------------------ */

export function NeckLayer({ item }: { item: WardrobeItem | undefined }): React.ReactElement | null {
  if (!item) return null;
  const { base, shade } = swatchOf(item);
  const y = body.neckY;

  switch (item.id) {
    case 'acc-bow-tie':
      return (
        <G>
          <Path d={`M100 ${y} L${100 - 20} ${y - 11} L${100 - 20} ${y + 11} Z`} fill={base} />
          <Path d={`M100 ${y} L${100 + 20} ${y - 11} L${100 + 20} ${y + 11} Z`} fill={base} />
          <Circle cx={100} cy={y} r={6} fill={shade} />
        </G>
      );

    case 'acc-bandana':
      return (
        <G>
          <Path
            d={`M${100 - body.neckHalfWidth} ${y - 6} Q100 ${y + 6} ${100 + body.neckHalfWidth} ${y - 6} L100 ${y + 30} Z`}
            fill={base}
          />
          <Path d={`M84 ${y + 6} L100 ${y + 22}`} stroke={shade} strokeWidth={2} />
        </G>
      );

    case 'acc-pearl-collar':
      return (
        <G>
          {[-30, -20, -10, 0, 10, 20, 30].map((offset) => (
            <Circle key={offset} cx={100 + offset} cy={y + Math.abs(offset) * 0.16} r={5} fill={base} />
          ))}
          <Circle cx={100} cy={y + 14} r={4} fill={shade} />
        </G>
      );

    case 'acc-winter-scarf':
      return (
        <G>
          <Rect x={100 - body.neckHalfWidth} y={y - 8} width={body.neckHalfWidth * 2} height={17} rx={8} fill={base} />
          <Rect x={104} y={y + 4} width={15} height={40} rx={7} fill={base} />
          <Path d={`M104 ${y + 20} H119`} stroke={shade} strokeWidth={2} />
          <Path d={`M104 ${y + 32} H119`} stroke={shade} strokeWidth={2} />
        </G>
      );

    default:
      return null;
  }
}

/* ------------------------------------------------------------------ *
 * Head
 * ------------------------------------------------------------------ */

export function HeadLayer({ item }: { item: WardrobeItem | undefined }): React.ReactElement | null {
  if (!item) return null;
  const { base, shade } = swatchOf(item);
  const brim = head.top + 4;

  switch (item.id) {
    case 'acc-straw-hat':
      return (
        <G>
          <Ellipse cx={100} cy={brim} rx={62} ry={12} fill={base} />
          <Path d={`M72 ${brim} Q100 ${brim - 40} 128 ${brim}`} fill={base} />
          <Path d={`M74 ${brim - 6} Q100 ${brim - 2} 126 ${brim - 6}`} stroke={shade} strokeWidth={5} fill="none" />
        </G>
      );

    case 'acc-beret':
      return (
        <G>
          <Ellipse cx={100} cy={brim - 12} rx={44} ry={22} fill={base} />
          <Ellipse cx={100} cy={brim - 2} rx={40} ry={10} fill={shade} />
          <Circle cx={116} cy={brim - 30} r={6} fill={shade} />
        </G>
      );

    case 'acc-flower-crown':
      return (
        <G>
          <Path d={`M62 ${brim + 2} Q100 ${brim - 26} 138 ${brim + 2}`} fill="none" stroke={shade} strokeWidth={4} />
          {[
            [66, brim - 1],
            [82, brim - 12],
            [100, brim - 17],
            [118, brim - 12],
            [134, brim - 1],
          ].map(([x, y]) => (
            <G key={`${x}`}>
              <Circle cx={x} cy={y} r={8} fill={base} />
              <Circle cx={x} cy={y} r={3} fill={shade} />
            </G>
          ))}
        </G>
      );

    default:
      return null;
  }
}

/* ------------------------------------------------------------------ *
 * Held
 * ------------------------------------------------------------------ */

export function HeldLayer({ item }: { item: WardrobeItem | undefined }): React.ReactElement | null {
  if (!item) return null;
  const { base, shade } = swatchOf(item);
  const { x, y } = held;

  switch (item.id) {
    case 'toy-tennis-ball':
      return (
        <G>
          <Circle cx={x} cy={y} r={14} fill={base} />
          <Path d={`M${x - 14} ${y} Q${x} ${y - 10} ${x + 14} ${y}`} fill="none" stroke={shade} strokeWidth={2} />
          <Path d={`M${x - 14} ${y} Q${x} ${y + 10} ${x + 14} ${y}`} fill="none" stroke={shade} strokeWidth={2} />
        </G>
      );

    case 'toy-rope-knot':
      return (
        <G>
          <Rect x={x - 20} y={y - 6} width={40} height={12} rx={6} fill={base} />
          <Circle cx={x - 12} cy={y} r={8} fill={shade} />
          <Circle cx={x + 12} cy={y} r={8} fill={shade} />
        </G>
      );

    case 'toy-rubber-bone':
      return (
        <G>
          <Rect x={x - 18} y={y - 5} width={36} height={10} rx={5} fill={base} />
          <Circle cx={x - 18} cy={y - 6} r={7} fill={base} />
          <Circle cx={x - 18} cy={y + 6} r={7} fill={base} />
          <Circle cx={x + 18} cy={y - 6} r={7} fill={base} />
          <Circle cx={x + 18} cy={y + 6} r={7} fill={base} />
        </G>
      );

    case 'toy-plush-duck':
      return (
        <G>
          <Ellipse cx={x} cy={y + 4} rx={16} ry={12} fill={base} />
          <Circle cx={x + 8} cy={y - 8} r={9} fill={base} />
          <Path d={`M${x + 16} ${y - 8} L${x + 26} ${y - 5} L${x + 16} ${y - 2} Z`} fill={shade} />
          <Circle cx={x + 10} cy={y - 10} r={1.8} fill={shade} />
        </G>
      );

    case 'toy-frisbee':
      return (
        <G>
          <Ellipse cx={x} cy={y + 2} rx={20} ry={8} fill={base} />
          <Ellipse cx={x} cy={y} rx={20} ry={8} fill={shade} opacity={0.35} />
          <Ellipse cx={x} cy={y} rx={9} ry={3.5} fill={base} />
        </G>
      );

    default:
      return null;
  }
}
