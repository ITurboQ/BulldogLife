/**
 * The surface everything sits on.
 *
 * Four variants, because a screen needs a hierarchy of surfaces and inventing one per screen is
 * how a warm palette turns into eleven slightly different beiges:
 *
 *   plain    a raised cream card — the default
 *   sunken   a recessed well, for empty states and grouped rows
 *   outline  a bordered card with no fill, for things that are not yet owned
 *   accent   the powder pink card, used once per screen at most
 */

import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

export type CardVariant = 'plain' | 'sunken' | 'outline' | 'accent';

export interface CardProps {
  children: React.ReactNode;
  variant?: CardVariant;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  style?: StyleProp<ViewStyle>;
}

export function Card({
  children,
  variant = 'plain',
  padding = 'md',
  style,
}: CardProps): React.ReactElement {
  const theme = useTheme();

  const surface: Record<CardVariant, ViewStyle> = {
    plain: {
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.border,
      borderWidth: StyleSheet.hairlineWidth,
    },
    sunken: {
      backgroundColor: theme.colors.surfaceAlt,
      borderColor: theme.colors.border,
      borderWidth: StyleSheet.hairlineWidth,
    },
    outline: {
      backgroundColor: 'transparent',
      borderColor: theme.colors.borderStrong,
      borderWidth: 1,
    },
    accent: {
      backgroundColor: theme.colors.accentSoft,
      borderColor: theme.colors.accent,
      borderWidth: 1,
    },
  };

  const pad = {
    none: 0,
    sm: theme.spacing.md,
    md: theme.spacing.base,
    lg: theme.spacing.xl,
  }[padding];

  return (
    <View
      style={[
        {
          borderRadius: theme.radius.xl,
          padding: pad,
          // A shadow this soft is almost invisible on cream, which is the point — it separates the
          // card from the background without drawing a line under it.
          shadowColor: theme.colors.shadow,
          shadowOpacity: theme.mode === 'light' ? 0.07 : 0.3,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 4 },
          elevation: variant === 'plain' ? 1 : 0,
        },
        surface[variant],
        style,
      ]}
    >
      {children}
    </View>
  );
}
