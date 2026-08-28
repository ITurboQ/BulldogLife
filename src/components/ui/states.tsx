/**
 * Loading, empty and error.
 *
 * Every data-driven screen has all three, and they live here so that "no items yet" and "no
 * check-ins yet" are the same component with different words — not two different ideas of what an
 * empty screen looks like, invented three weeks apart.
 *
 * The empty state always offers the action that would fill it. An empty screen that only says
 * "nothing here" is a dead end, and the brief rules dead ends out.
 */

import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

import { Button } from './Button';
import { Card } from './Card';
import { Text } from './Text';

export interface ListEmptyProps {
  icon: React.ReactNode;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function ListEmpty({
  icon,
  title,
  message,
  actionLabel,
  onAction,
}: ListEmptyProps): React.ReactElement {
  const theme = useTheme();

  return (
    <Card variant="sunken" padding="lg" style={styles.block}>
      <View
        style={[
          styles.iconWell,
          { backgroundColor: theme.colors.surface, borderRadius: theme.radius.pill },
        ]}
      >
        {icon}
      </View>
      <Text variant="h3" align="center">
        {title}
      </Text>
      <Text variant="small" tone="muted" align="center">
        {message}
      </Text>
      {actionLabel && onAction && (
        <Button label={actionLabel} onPress={onAction} variant="secondary" fullWidth={false} />
      )}
    </Card>
  );
}

export interface ListErrorProps {
  message: string;
  onRetry?: () => void;
}

export function ListError({ message, onRetry }: ListErrorProps): React.ReactElement {
  const theme = useTheme();

  return (
    <Card
      variant="outline"
      padding="lg"
      style={[styles.block, { borderColor: theme.colors.danger }]}
    >
      <Text variant="h3" tone="danger" align="center">
        Something went wrong
      </Text>
      <Text variant="small" tone="muted" align="center">
        {message}
      </Text>
      {onRetry && (
        <Button label="Try again" onPress={onRetry} variant="secondary" fullWidth={false} />
      )}
    </Card>
  );
}

/**
 * The loading state.
 *
 * Blocks in the shape of the content that is coming, not a spinner — the database is local so the
 * wait is short, and a shape that matches what arrives makes it feel shorter still. No shimmer: a
 * pulsing skeleton is motion for its own sake, and the client's note is against it.
 */
export function ListSkeleton({ rows = 3 }: { rows?: number }): React.ReactElement {
  const theme = useTheme();

  return (
    <View style={{ gap: theme.spacing.md }} accessibilityLabel="Loading">
      {Array.from({ length: rows }).map((_, index) => (
        <View
          key={index}
          style={[
            styles.skeletonRow,
            { backgroundColor: theme.colors.surfaceAlt, borderRadius: theme.radius.xl },
          ]}
        >
          <View
            style={[
              styles.skeletonAvatar,
              { backgroundColor: theme.colors.surfaceSunken, borderRadius: theme.radius.pill },
            ]}
          />
          <View style={styles.skeletonLines}>
            <View
              style={[
                styles.skeletonLine,
                { backgroundColor: theme.colors.surfaceSunken, width: '60%' },
              ]}
            />
            <View
              style={[
                styles.skeletonLine,
                { backgroundColor: theme.colors.surfaceSunken, width: '35%' },
              ]}
            />
          </View>
        </View>
      ))}
    </View>
  );
}

/** The chart-shaped loading state: a block the size the chart will be. */
export function ChartSkeleton({ height = 180 }: { height?: number }): React.ReactElement {
  const theme = useTheme();

  return (
    <View
      accessibilityLabel="Loading"
      style={{
        height,
        backgroundColor: theme.colors.surfaceAlt,
        borderRadius: theme.radius.lg,
      }}
    />
  );
}

const styles = StyleSheet.create({
  block: { alignItems: 'center', gap: 12 },
  iconWell: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  skeletonRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  skeletonAvatar: { width: 44, height: 44 },
  skeletonLines: { flexGrow: 1, gap: 8 },
  skeletonLine: { height: 10, borderRadius: 5 },
});
