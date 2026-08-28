/**
 * Typography.
 *
 * Every string in the app goes through here, so a font family or a line height is changed once.
 * `variant` picks from the scale in `tokens.ts`; `tone` picks a role colour. Neither takes a raw
 * value, which is what keeps the palette from leaking into screens.
 */

import React from 'react';
import { Text as RNText, type StyleProp, type TextProps, type TextStyle } from 'react-native';

import { useTheme, type Theme } from '@/theme/ThemeProvider';

export type TextVariant = keyof Theme['type'];
export type TextTone = 'default' | 'muted' | 'faint' | 'accent' | 'gold' | 'danger' | 'success' | 'onAccent';

export interface AppTextProps extends TextProps {
  variant?: TextVariant;
  tone?: TextTone;
  align?: 'left' | 'center' | 'right';
  style?: StyleProp<TextStyle>;
  children: React.ReactNode;
}

export function Text({
  variant = 'body',
  tone = 'default',
  align = 'left',
  style,
  children,
  ...rest
}: AppTextProps): React.ReactElement {
  const theme = useTheme();

  const color = {
    default: theme.colors.text,
    muted: theme.colors.textMuted,
    faint: theme.colors.textFaint,
    accent: theme.colors.accentDeep,
    gold: theme.colors.goldDeep,
    danger: theme.colors.danger,
    success: theme.colors.success,
    onAccent: theme.colors.onAccent,
  }[tone];

  return (
    <RNText {...rest} style={[theme.type[variant], { color, textAlign: align }, style]}>
      {children}
    </RNText>
  );
}
