/**
 * The bulldog.
 *
 * One SVG, drawn from `geometry.ts`, wearing whatever is equipped. It breathes — a slow scale
 * between 0.985 and 1.0, never above 1, which is a breath rather than a pulse (PLAN.md §2.5).
 *
 * `reaction` is the short state change each care action plays: the dog closes its eyes for a nap,
 * a bowl appears when it is fed, paw prints after a walk, a ball after playing. It is set by the
 * Home screen and cleared on a timer there, so this component stays a pure drawing of the state it
 * is handed.
 */

import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { useBreath } from '@/components/ui/motion';
import type { CareKind, WardrobeItem } from '@/domain/types';
import { coatVariants, mascotInk } from '@/theme/itemPalette';
import { useTheme } from '@/theme/ThemeProvider';

import { body, floor, head, VIEW_BOX } from './geometry';
import { BodyLayer, HeadLayer, HeldLayer, NeckLayer, SceneLayer } from './outfits';

export interface BulldogProps {
  /** Coat variant id from `coatVariants`. Falls back to the first coat if unknown. */
  variant: string;
  size?: number;
  equipped?: Partial<Record<WardrobeItem['slot'], WardrobeItem>>;
  reaction?: CareKind | null;
  /** Off for the small preview in the wardrobe, where a room behind the dog would be clutter. */
  showScene?: boolean;
  breathing?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function Bulldog({
  variant,
  size = 240,
  equipped = {},
  reaction = null,
  showScene = true,
  breathing = true,
  style,
  testID,
}: BulldogProps): React.ReactElement {
  const theme = useTheme();
  const breath = useBreath(0.015);

  const coat = coatVariants.find((entry) => entry.id === variant) ?? coatVariants[0]!;
  const line = mascotInk;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: breathing ? breath.value : 1 }],
  }));

  const eyesClosed = reaction === 'rest';

  return (
    <View style={style} testID={testID}>
      <Animated.View style={animatedStyle}>
        <Svg width={size} height={size} viewBox={`0 0 ${VIEW_BOX} ${VIEW_BOX}`}>
          {showScene && <SceneLayer item={equipped.scene} />}

          {/* The ground shadow. Soft and wide, so the dog sits on something rather than floating. */}
          <Ellipse
            cx={100}
            cy={floor.y + 4}
            rx={floor.halfWidth}
            ry={9}
            fill={theme.colors.shadow}
            opacity={theme.mode === 'light' ? 0.09 : 0.28}
          />

          {/* Body, then paws, then whatever it is wearing. */}
          <Rect
            x={body.left}
            y={body.top}
            width={body.right - body.left}
            height={body.bottom - body.top}
            rx={body.radius}
            fill={coat.coat}
          />
          <Ellipse cx={100 - body.pawOffset} cy={body.pawY} rx={body.pawRx} ry={body.pawRy} fill={coat.muzzle} />
          <Ellipse cx={100 + body.pawOffset} cy={body.pawY} rx={body.pawRx} ry={body.pawRy} fill={coat.muzzle} />

          <BodyLayer item={equipped.body} />
          <NeckLayer item={equipped.neck} />

          {/* Ears first so the head's corners cover the joint — same order as the icon. */}
          <G>
            <Rect
              x={100 - head.earOuter}
              y={head.earTop}
              width={head.earOuter - head.earInner}
              height={head.earBottom - head.earTop}
              rx={head.earRadius}
              fill={coat.coat}
            />
            <Rect
              x={100 + head.earInner}
              y={head.earTop}
              width={head.earOuter - head.earInner}
              height={head.earBottom - head.earTop}
              rx={head.earRadius}
              fill={coat.coat}
            />
          </G>

          <Rect
            x={head.muzzleLeft}
            y={head.muzzleTop}
            width={head.muzzleRight - head.muzzleLeft}
            height={head.muzzleBottom - head.muzzleTop}
            rx={head.muzzleRadius}
            fill={coat.coat}
          />

          <Rect
            x={head.left}
            y={head.top}
            width={head.right - head.left}
            height={head.bottom - head.top}
            rx={head.radius}
            fill={coat.coat}
          />

          {/* The eye patch that makes each coat recognisable at a glance on Home. */}
          {coat.patch && (
            <Ellipse cx={100 - head.eyeX} cy={head.eyeY - 2} rx={20} ry={17} fill={coat.patch} />
          )}

          <Rect
            x={head.muzzleLeft}
            y={head.muzzleTop}
            width={head.muzzleRight - head.muzzleLeft}
            height={head.muzzleBottom - head.muzzleTop}
            rx={head.muzzleRadius}
            fill={coat.muzzle}
          />

          {/* Brow: outer end high, inner end low. That angle is the whole bulldog scowl. */}
          <Path
            d={`M${100 - head.browOuterX} ${head.browOuterY} L${100 - head.browInnerX} ${head.browInnerY}`}
            stroke={line}
            strokeWidth={head.stroke}
            strokeLinecap="round"
          />
          <Path
            d={`M${100 + head.browOuterX} ${head.browOuterY} L${100 + head.browInnerX} ${head.browInnerY}`}
            stroke={line}
            strokeWidth={head.stroke}
            strokeLinecap="round"
          />

          {eyesClosed ? (
            <G>
              <Path
                d={`M${100 - head.eyeX - 6} ${head.eyeY} q6 5 12 0`}
                fill="none"
                stroke={line}
                strokeWidth={head.stroke}
                strokeLinecap="round"
              />
              <Path
                d={`M${100 + head.eyeX - 6} ${head.eyeY} q6 5 12 0`}
                fill="none"
                stroke={line}
                strokeWidth={head.stroke}
                strokeLinecap="round"
              />
            </G>
          ) : (
            <G>
              <Circle cx={100 - head.eyeX} cy={head.eyeY} r={head.eyeR} fill={line} />
              <Circle cx={100 + head.eyeX} cy={head.eyeY} r={head.eyeR} fill={line} />
            </G>
          )}

          <Rect
            x={100 - head.noseX}
            y={head.noseTop}
            width={head.noseX * 2}
            height={head.noseBottom - head.noseTop}
            rx={head.noseRadius}
            fill={line}
          />
          <Path
            d={`M100 ${head.noseBottom} V${head.mouthStem}`}
            stroke={line}
            strokeWidth={head.stroke}
            strokeLinecap="round"
          />
          <Path
            d={`M${100 - head.jowlX * 2} ${head.mouthStem} a${head.jowlR} ${head.jowlR} 0 0 0 ${head.jowlX * 2} 0`}
            fill="none"
            stroke={line}
            strokeWidth={head.stroke}
            strokeLinecap="round"
          />
          <Path
            d={`M100 ${head.mouthStem} a${head.jowlR} ${head.jowlR} 0 0 0 ${head.jowlX * 2} 0`}
            fill="none"
            stroke={line}
            strokeWidth={head.stroke}
            strokeLinecap="round"
          />

          <HeadLayer item={equipped.head} />
          <HeldLayer item={equipped.held} />

          <Reaction reaction={reaction} tint={theme.colors.brown} accent={theme.colors.accent} />
        </Svg>
      </Animated.View>
    </View>
  );
}

/**
 * The short state change after a care action.
 *
 * Static shapes, not motion: the dog is already breathing, and something else moving at the same
 * time would be the "cartoon chaotic" the brief rules out. The Home screen clears this after a
 * couple of seconds.
 */
function Reaction({
  reaction,
  tint,
  accent,
}: {
  reaction: CareKind | null;
  tint: string;
  accent: string;
}): React.ReactElement | null {
  switch (reaction) {
    case 'feed':
      return (
        <G>
          <Path d={`M60 178 h44 a4 4 0 0 1 -4 12 h-36 a4 4 0 0 1 -4 -12 Z`} fill={tint} />
          <Ellipse cx={82} cy={178} rx={22} ry={6} fill={accent} />
        </G>
      );

    case 'walk':
      return (
        <G>
          {[
            { x: 26, y: 168 },
            { x: 44, y: 182 },
          ].map(({ x, y }) => (
            <G key={x}>
              <Ellipse cx={x} cy={y} rx={6} ry={7} fill={tint} fillOpacity={0.75} />
              <Circle cx={x - 6} cy={y - 8} r={2.4} fill={tint} fillOpacity={0.75} />
              <Circle cx={x} cy={y - 10} r={2.4} fill={tint} fillOpacity={0.75} />
              <Circle cx={x + 6} cy={y - 8} r={2.4} fill={tint} fillOpacity={0.75} />
            </G>
          ))}
        </G>
      );

    case 'play':
      return (
        <G>
          <Circle cx={36} cy={176} r={13} fill={accent} />
          <Path d={`M23 176 q13 -9 26 0`} fill="none" stroke={tint} strokeWidth={2} />
          <Path d={`M23 176 q13 9 26 0`} fill="none" stroke={tint} strokeWidth={2} />
        </G>
      );

    case 'rest':
      return (
        <G>
          <Path d={`M164 32 a15 15 0 1 0 12 24 a12 12 0 0 1 -12 -24 Z`} fill={accent} />
        </G>
      );

    default:
      return null;
  }
}
