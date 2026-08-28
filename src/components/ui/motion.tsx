/**
 * The motion primitives, and the only place `withTiming` is called.
 *
 * The client bans bouncy, springy motion, so this file contains no spring and no easing that
 * overshoots. Entrances fade and rise; presses scale *down*; charts draw themselves in; the dog
 * breathes. Anything that wanted to overshoot would have to add a new primitive here, where the
 * rule is visible, rather than scattering a `withSpring` into a screen.
 *
 * `tools/audit-motion.js` fails the build on `withSpring`, on spring config keys, and on any
 * transform scale above 1. See PLAN.md §2.5.
 */

import React, { useEffect } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { duration } from '@/theme/tokens';

/** Decelerating, never overshooting. Everything that enters uses this curve. */
const ENTER_EASING = Easing.out(Easing.cubic);
const PRESS_EASING = Easing.inOut(Easing.quad);
const BREATH_EASING = Easing.inOut(Easing.sin);

export interface FadeInViewProps {
  children: React.ReactNode;
  /** Milliseconds to wait before starting — used to stagger a list without a stagger library. */
  delay?: number;
  /** Distance in dp the content rises from. 0 fades in place. */
  offset?: number;
  style?: StyleProp<ViewStyle>;
}

export function FadeInView({
  children,
  delay = 0,
  offset = 10,
  style,
}: FadeInViewProps): React.ReactElement {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      delay,
      withTiming(1, { duration: duration.base, easing: ENTER_EASING }),
    );
  }, [delay, progress]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * offset }],
  }));

  return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>;
}

export interface PressableScaleProps extends PressableProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** How far down the press goes. Never above 1 — that would be a bounce. */
  activeScale?: number;
}

/**
 * The app's only touchable.
 *
 * Android's default ripple is a grey circle expanding under a soft cream card, which is not the
 * material this app is made of, so `android_ripple` is disabled and the feedback is a short
 * scale-down instead — identical on both platforms and quiet enough for the mood.
 */
export function PressableScale({
  children,
  style,
  activeScale = 0.97,
  onPressIn,
  onPressOut,
  ...rest
}: PressableScaleProps): React.ReactElement {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Pressable
      {...rest}
      android_ripple={null}
      onPressIn={(event) => {
        scale.value = withTiming(activeScale, { duration: duration.fast, easing: PRESS_EASING });
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        scale.value = withTiming(1, { duration: duration.fast, easing: PRESS_EASING });
        onPressOut?.(event);
      }}
    >
      <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>
    </Pressable>
  );
}

/**
 * The idle bulldog's breath.
 *
 * Scales between `1 - depth` and `1` — never above, so it is a breath and not a pulse. A 2.6 s
 * cycle is slow enough to read as an animal at rest; anything faster reads as anxious, which is
 * the opposite of what this screen is for.
 */
export function useBreath(depth = 0.015): SharedValue<number> {
  const scale = useSharedValue(1);

  useEffect(() => {
    scale.value = withRepeat(
      withSequence(
        withTiming(1 - depth, { duration: duration.breath / 2, easing: BREATH_EASING }),
        withTiming(1, { duration: duration.breath / 2, easing: BREATH_EASING }),
      ),
      -1,
      false,
    );
  }, [depth, scale]);

  return scale;
}

/**
 * A number that counts up to its target.
 *
 * Used for the coin balance after a reward. The count is state rather than a shared value because
 * the digits are text, and re-rendering 25 times over 800 ms is cheaper than the machinery needed
 * to drive text from the UI thread.
 */
export function useCountUp(target: number, enabled = true): number {
  const [value, setValue] = React.useState(enabled ? 0 : target);

  useEffect(() => {
    if (!enabled) {
      setValue(target);
      return;
    }

    const started = Date.now();
    const timer = setInterval(() => {
      const elapsed = Date.now() - started;
      const t = Math.min(1, elapsed / duration.count);
      // Same ease-out curve as every entrance, so the number lands with the card it sits on.
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(target * eased));
      if (t >= 1) clearInterval(timer);
    }, 32);

    return () => clearInterval(timer);
  }, [target, enabled]);

  return value;
}

/** A shared value that animates from 0 to 1 once, for charts that draw themselves in. */
export function useDrawIn(delay = 0, deps: unknown[] = []): SharedValue<number> {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = 0;
    progress.value = withDelay(
      delay,
      withTiming(1, { duration: duration.slow, easing: ENTER_EASING }),
    );
    // The caller re-runs the draw when its data changes; `progress` is stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [delay, ...deps]);

  return progress;
}
