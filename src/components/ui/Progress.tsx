/**
 * The level bar, and the small progress bar on a quest row.
 *
 * Fills from left to right once, with the same ease-out every entrance uses. It never animates
 * backwards and never overshoots the track.
 */

import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { useTheme } from '@/theme/ThemeProvider';

import { useDrawIn } from './motion';

export interface ProgressProps {
  /** 0 to 1. Values outside are clamped rather than drawn outside the track. */
  value: number;
  height?: number;
  tone?: 'accent' | 'gold' | 'success';
  trackTone?: 'sunken' | 'surface';
}

export function Progress({
  value,
  height = 8,
  tone = 'accent',
  trackTone = 'sunken',
}: ProgressProps): React.ReactElement {
  const theme = useTheme();
  const clamped = Math.min(1, Math.max(0, value));
  const progress = useDrawIn(0, [clamped]);

  const fill = {
    accent: theme.colors.accent,
    gold: theme.colors.gold,
    success: theme.colors.success,
  }[tone];

  const animatedStyle = useAnimatedStyle(() => ({
    width: `${clamped * progress.value * 100}%`,
  }));

  return (
    <View
      style={[
        styles.track,
        {
          height,
          borderRadius: height / 2,
          backgroundColor:
            trackTone === 'sunken' ? theme.colors.surfaceSunken : theme.colors.surface,
        },
      ]}
    >
      <Animated.View
        style={[{ height, borderRadius: height / 2, backgroundColor: fill }, animatedStyle]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { overflow: 'hidden', width: '100%' },
});
