/**
 * The page frame: safe area, background, scrolling, the content width cap and the entrance fade.
 *
 * Every route renders inside one of these, which is what makes the gentle screen transition the
 * brief asks for a property of the app rather than something each screen remembers to do.
 *
 * Note the `flexGrow: 1` on the content container rather than `flex: 1`. Inside a ScrollView's
 * content container, `flex: 1` means a zero flex-basis with nothing to grow into, and the failure
 * is silent and specific: fixed-height children still paint while every line of text vanishes.
 * `tools/audit-motion.js` has a rule for it.
 */

import React from 'react';
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/ThemeProvider';

import { FadeInView } from './motion';

export interface ScreenProps {
  children: React.ReactNode;
  /** Turn off to lay a screen out by hand — the first-run pages centre their own content. */
  scroll?: boolean;
  /** Extra bottom padding, so a tab bar never sits on top of the last card. */
  bottomInset?: number;
  contentStyle?: StyleProp<ViewStyle>;
  testID?: string;
}

export function Screen({
  children,
  scroll = true,
  bottomInset = 0,
  contentStyle,
  testID,
}: ScreenProps): React.ReactElement {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const padding = {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: insets.top + theme.spacing.base,
    paddingBottom: insets.bottom + theme.spacing.xl + bottomInset,
  };

  /*
   * `contentStyle` is applied to this column, not to the container around it.
   *
   * The container holds exactly one child, so `justifyContent` on it does nothing at all — a
   * screen asking for `space-between` would silently bunch at the top with dead space beneath.
   * The column is the element with the children, so it is the one that has to receive the layout.
   */
  const inner = (
    <FadeInView
      style={[
        styles.column,
        { maxWidth: theme.contentMaxWidth },
        !scroll && styles.columnFill,
        contentStyle,
      ]}
    >
      {children}
    </FadeInView>
  );

  if (!scroll) {
    return (
      <View
        testID={testID}
        style={[styles.root, { backgroundColor: theme.colors.background }, padding]}
      >
        {inner}
      </View>
    );
  }

  return (
    <ScrollView
      testID={testID}
      style={{ backgroundColor: theme.colors.background }}
      contentContainerStyle={[styles.scrollContent, padding]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {inner}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flexGrow: 1, alignItems: 'center' },
  scrollContent: { flexGrow: 1, alignItems: 'center' },
  column: { alignSelf: 'stretch', width: '100%' },
  // Only the non-scrolling screens fill the height; inside a ScrollView a growing child would
  // fight the content container for the same space.
  columnFill: { flexGrow: 1 },
});
