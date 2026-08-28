/**
 * Text input.
 *
 * There are exactly two in the app: the dog's name at first run, and the wardrobe search box.
 * Neither collects anything about a person — no email, no account, nothing that leaves the device.
 */

import React from 'react';
import { StyleSheet, TextInput, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

import { Text } from './Text';

export interface FieldProps {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  label?: string;
  hint?: string;
  maxLength?: number;
  autoFocus?: boolean;
  icon?: React.ReactNode;
  onSubmitEditing?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function Field({
  value,
  onChangeText,
  placeholder,
  label,
  hint,
  maxLength,
  autoFocus = false,
  icon,
  onSubmitEditing,
  style,
  testID,
}: FieldProps): React.ReactElement {
  const theme = useTheme();

  return (
    <View style={[styles.wrapper, style]}>
      {label && (
        <Text variant="label" tone="muted">
          {label.toUpperCase()}
        </Text>
      )}

      <View
        style={[
          styles.field,
          {
            borderRadius: theme.radius.lg,
            borderColor: theme.colors.border,
            backgroundColor: theme.colors.surface,
            paddingHorizontal: theme.spacing.base,
          },
        ]}
      >
        {icon}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.textFaint}
          maxLength={maxLength}
          autoFocus={autoFocus}
          onSubmitEditing={onSubmitEditing}
          returnKeyType="done"
          // No autocomplete and no keyboard learning: nothing typed here is a name the keyboard
          // should remember, and an app that collects nothing should not train a dictionary either.
          autoCorrect={false}
          autoComplete="off"
          testID={testID}
          style={[theme.type.body, styles.input, { color: theme.colors.text }]}
        />
      </View>

      {hint && (
        <Text variant="small" tone="faint">
          {hint}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 6 },
  field: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, minHeight: 52 },
  input: { flexGrow: 1, paddingVertical: 12 },
});
