/**
 * Chart 1: care actions, stacked.
 *
 * Each bar is one bucket — a day in the week and month windows, a single care action in the day
 * window — split into coloured segments so you can see at a glance that Tuesday was three walks
 * and no food.
 *
 * The bars grow from the axis once, driven by `useDrawIn`. Growth only: a bar that overshot its
 * value and settled back would be exactly the bounce the client ruled out.
 */

import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedProps, type SharedValue } from 'react-native-reanimated';
import Svg, { Line, Rect, Text as SvgText } from 'react-native-svg';

import { useDrawIn } from '@/components/ui/motion';
import type { CareKind } from '@/domain/types';
import { useTheme } from '@/theme/ThemeProvider';

import { bandCentres, buildAxis, labelStride, niceMax } from './scale';

const AnimatedRect = Animated.createAnimatedComponent(Rect);

export interface BarSegment {
  kind: CareKind;
  value: number;
}

export interface Bar {
  key: string;
  label: string;
  segments: BarSegment[];
}

export interface BarChartProps {
  bars: Bar[];
  width: number;
  height?: number;
}

export function BarChart({ bars, width, height = 190 }: BarChartProps): React.ReactElement {
  const theme = useTheme();
  const progress = useDrawIn(60, [bars.length, bars.map((bar) => bar.key).join()]);

  const totals = bars.map((bar) => bar.segments.reduce((sum, segment) => sum + segment.value, 0));
  const axis = buildAxis({ width, height, max: niceMax(totals) });
  const centres = bandCentres(axis.plot, bars.length);

  const band = bars.length > 0 ? axis.plot.width / bars.length : 0;
  const barWidth = Math.max(6, Math.min(28, band * 0.6));
  const stride = labelStride(bars.length);

  const colorOf: Record<CareKind, string> = {
    feed: theme.colors.feed,
    walk: theme.colors.walk,
    play: theme.colors.play,
    rest: theme.colors.rest,
  };

  return (
    <View style={styles.wrapper}>
      <Svg width={width} height={height}>
        {/* Grid and the value labels down the left. */}
        {axis.ticks.map((tick) => (
          <React.Fragment key={tick}>
            <Line
              x1={axis.plot.x}
              y1={axis.toY(tick)}
              x2={axis.plot.x + axis.plot.width}
              y2={axis.toY(tick)}
              stroke={theme.colors.border}
              strokeWidth={1}
            />
            <SvgText
              x={axis.plot.x - 6}
              y={axis.toY(tick) + 4}
              fill={theme.colors.textFaint}
              fontSize={10}
              fontFamily={theme.type.small.fontFamily}
              textAnchor="end"
            >
              {String(Math.round(tick))}
            </SvgText>
          </React.Fragment>
        ))}

        {bars.map((bar, index) => {
          const centre = centres[index] ?? 0;
          let stackedBelow = 0;

          return (
            <React.Fragment key={bar.key}>
              {bar.segments
                .filter((segment) => segment.value > 0)
                .map((segment) => {
                  const base = stackedBelow;
                  stackedBelow += segment.value;
                  return (
                    <Segment
                      key={segment.kind}
                      x={centre - barWidth / 2}
                      width={barWidth}
                      baseY={axis.toY(base)}
                      topY={axis.toY(base + segment.value)}
                      color={colorOf[segment.kind]}
                      progress={progress}
                    />
                  );
                })}

              {index % stride === 0 || index === bars.length - 1 ? (
                <SvgText
                  x={centre}
                  y={height - 6}
                  fill={theme.colors.textMuted}
                  fontSize={10}
                  fontFamily={theme.type.small.fontFamily}
                  textAnchor="middle"
                >
                  {bar.label}
                </SvgText>
              ) : null}
            </React.Fragment>
          );
        })}
      </Svg>
    </View>
  );
}

/**
 * One coloured block of a stack.
 *
 * `y` and `height` are animated together so the block stays pinned to the axis while it grows —
 * animating height alone would make it grow downwards out of the chart.
 */
function Segment({
  x,
  width,
  baseY,
  topY,
  color,
  progress,
}: {
  x: number;
  width: number;
  baseY: number;
  topY: number;
  color: string;
  progress: SharedValue<number>;
}): React.ReactElement {
  const animatedProps = useAnimatedProps(() => {
    const grown = (baseY - topY) * progress.value;
    return { y: baseY - grown, height: Math.max(0, grown) };
  });

  return <AnimatedRect x={x} width={width} rx={3} fill={color} animatedProps={animatedProps} />;
}

const styles = StyleSheet.create({
  wrapper: { alignItems: 'flex-start' },
});
