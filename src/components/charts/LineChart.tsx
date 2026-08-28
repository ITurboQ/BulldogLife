/**
 * Chart 2: mood over time.
 *
 * A 1-5 line from the user's own check-ins. Days without a check-in are `null` and the line breaks
 * across them — joining a Monday to a Thursday with a straight line would invent two readings that
 * were never given, which is the one thing a mood chart must not do.
 *
 * The line draws itself in left to right using `strokeDashoffset`, which needs no easing of its own
 * and cannot overshoot.
 */

import React from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedProps } from 'react-native-reanimated';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';

import { useDrawIn } from '@/components/ui/motion';
import { useTheme } from '@/theme/ThemeProvider';

import { bandCentres, buildAxis, labelStride } from './scale';

const AnimatedPath = Animated.createAnimatedComponent(Path);

export interface LinePoint {
  label: string;
  value: number | null;
}

export interface LineChartProps {
  points: LinePoint[];
  width: number;
  height?: number;
}

export function LineChart({ points, width, height = 190 }: LineChartProps): React.ReactElement {
  const theme = useTheme();
  const progress = useDrawIn(80, [points.length, points.map((point) => point.value).join()]);

  const axis = buildAxis({ width, height, min: 1, max: 5, tickCount: 4 });
  const centres = bandCentres(axis.plot, points.length);
  const stride = labelStride(points.length);

  /*
   * One `d` string with a `M` at the start of every run of real readings, so a gap in the data is
   * a gap in the line rather than a jump across it.
   */
  const segments: string[] = [];
  let open = false;

  points.forEach((point, index) => {
    if (point.value === null) {
      open = false;
      return;
    }
    const x = centres[index] ?? 0;
    const y = axis.toY(point.value);
    segments.push(`${open ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`);
    open = true;
  });

  const path = segments.join(' ');
  // Longer than the path can possibly be; an exact length would need a measurement pass.
  const dashLength = axis.plot.width + axis.plot.height * points.length;

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: dashLength * (1 - progress.value),
  }));

  return (
    <View>
      <Svg width={width} height={height}>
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

        {path.length > 0 && (
          <AnimatedPath
            d={path}
            fill="none"
            stroke={theme.colors.accentDeep}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={dashLength}
            animatedProps={animatedProps}
          />
        )}

        {points.map((point, index) =>
          point.value === null ? null : (
            <Circle
              key={point.label + String(index)}
              cx={centres[index] ?? 0}
              cy={axis.toY(point.value)}
              r={points.length > 14 ? 2.5 : 4}
              fill={theme.colors.surface}
              stroke={theme.colors.accentDeep}
              strokeWidth={2}
            />
          ),
        )}

        {points.map((point, index) =>
          index % stride === 0 || index === points.length - 1 ? (
            <SvgText
              key={`label-${point.label}-${index}`}
              x={centres[index] ?? 0}
              y={height - 6}
              fill={theme.colors.textMuted}
              fontSize={10}
              fontFamily={theme.type.small.fontFamily}
              textAnchor="middle"
            >
              {point.label}
            </SvgText>
          ) : null,
        )}
      </Svg>
    </View>
  );
}

