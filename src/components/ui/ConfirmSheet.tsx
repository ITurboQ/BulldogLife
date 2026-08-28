/**
 * The confirmation dialog, used for exactly one thing: erasing all local data.
 *
 * `Alert.alert` would be less code, but it draws a system dialog with system typography in the
 * middle of a screen that has spent its whole existence being warm and rounded — and on Android it
 * cannot be styled at all. `tools/audit-motion.js` bans `Alert.alert` so this stays the only way
 * the app asks "are you sure".
 *
 * The destructive option is never the default, and it says what it will destroy rather than "OK".
 */

import React from 'react';
import { Modal, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

import { Button } from './Button';
import { Card } from './Card';
import { Text } from './Text';

export interface ConfirmSheetProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmSheet({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Keep everything',
  onConfirm,
  onCancel,
}: ConfirmSheetProps): React.ReactElement {
  const theme = useTheme();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={[styles.backdrop, { backgroundColor: theme.colors.overlay }]}>
        <Card variant="plain" padding="lg" style={styles.sheet}>
          <Text variant="h2" align="center">
            {title}
          </Text>
          <Text variant="body" tone="muted" align="center">
            {message}
          </Text>

          <View style={styles.actions}>
            <Button label={cancelLabel} onPress={onCancel} variant="secondary" />
            <Button label={confirmLabel} onPress={onConfirm} variant="danger" />
          </View>
        </Card>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  sheet: { width: '100%', maxWidth: 380, gap: 12 },
  actions: { gap: 10, marginTop: 4 },
});
