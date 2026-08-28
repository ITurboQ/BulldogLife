/**
 * The rectangular button, for everything a heart would be too loud for.
 *
 * Primary is a filled accent pill, secondary a bordered one, ghost a bare label. `danger` exists
 * for exactly one action in the app — resetting the data — and looks different enough that it
 * cannot be confused with a normal confirm.
 */

import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

import { PressableScale } from './motion';
import { Text } from './Text';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: React.ReactNode;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled = false,
  fullWidth = true,
  style,
  testID,
}: ButtonProps): React.ReactElement {
  const theme = useTheme();

  const surface: Record<ButtonVariant, ViewStyle> = {
    primary: { backgroundColor: theme.colors.accent, borderColor: theme.colors.accent },
    secondary: { backgroundColor: theme.colors.surface, borderColor: theme.colors.borderStrong },
    ghost: { backgroundColor: 'transparent', borderColor: 'transparent' },
    danger: { backgroundColor: 'transparent', borderColor: theme.colors.danger },
  };

  const tone = {
    primary: 'onAccent',
    secondary: 'default',
    ghost: 'muted',
    danger: 'danger',
  }[variant] as 'onAccent' | 'default' | 'muted' | 'danger';

  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      testID={testID}
      style={[
        styles.button,
        {
          borderRadius: theme.radius.pill,
          paddingVertical: theme.spacing.md,
          paddingHorizontal: theme.spacing.xl,
          borderWidth: 1,
          opacity: disabled ? 0.45 : 1,
          alignSelf: fullWidth ? 'stretch' : 'center',
        },
        surface[variant],
        style,
      ]}
    >
      <View style={styles.row}>
        {icon}
        <Text variant="button" tone={tone} align="center">
          {label}
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: { alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
