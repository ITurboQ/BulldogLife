/**
 * The interface signature: a real heart-shaped button.
 *
 * A rotated square with two circles on top is the usual shortcut and it always looks like one, so
 * this is a single cubic path with the lobes and the point drawn deliberately. It is reserved for
 * primary actions — the four care actions on Home and the call to action in the first-run flow.
 * Filters, chips and back buttons are rectangles, because hearts everywhere would be noise rather
 * than a signature (PLAN.md §4.3).
 *
 * The press scales *down* to 0.97. The brief asked for 1.08 and a spring back; the client's note
 * bans bouncy motion and the note wins.
 */

import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme/ThemeProvider';

import { PressableScale } from './motion';
import { Text } from './Text';

/** Drawn in a 100x100 box: two lobes, a waist, and a point at the bottom centre. */
const HEART_PATH =
  'M50 86 C22 66 6 50 6 32 C6 17 17 7 30 7 C39 7 46 12 50 19 C54 12 61 7 70 7 C83 7 94 17 94 32 C94 50 78 66 50 86 Z';

export interface HeartButtonProps {
  label: string;
  /** Rendered inside the heart. A Lucide icon, sized by the caller. */
  icon?: React.ReactNode;
  /** A second line under the label — the coin reward, or the cooldown countdown. */
  caption?: string;
  onPress: () => void;
  disabled?: boolean;
  size?: number;
  /** `accent` is the powder pink fill; `gold` marks the one action the app is nudging toward. */
  tone?: 'accent' | 'gold';
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function HeartButton({
  label,
  icon,
  caption,
  onPress,
  disabled = false,
  size = 92,
  tone = 'accent',
  style,
  testID,
}: HeartButtonProps): React.ReactElement {
  const theme = useTheme();

  const fill = tone === 'gold' ? theme.colors.gold : theme.colors.accent;
  const stroke = tone === 'gold' ? theme.colors.goldDeep : theme.colors.accentDeep;

  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={caption ? `${label}, ${caption}` : label}
      accessibilityState={{ disabled }}
      testID={testID}
      style={[styles.container, { opacity: disabled ? 0.45 : 1 }, style]}
    >
      <View style={{ width: size, height: size }}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Path d={HEART_PATH} fill={fill} stroke={stroke} strokeWidth={2} strokeOpacity={0.35} />
        </Svg>

        {icon && (
          <View style={[styles.icon, { paddingBottom: size * 0.14 }]} pointerEvents="none">
            {icon}
          </View>
        )}
      </View>

      <View style={styles.labels}>
        <Text variant="label" tone="default" align="center">
          {label}
        </Text>
        {caption && (
          <Text variant="small" tone="muted" align="center">
            {caption}
          </Text>
        )}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: 6 },
  // The heart's visual centre sits above its geometric centre, because the bottom is a point.
  icon: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  labels: { alignItems: 'center', gap: 2 },
});
