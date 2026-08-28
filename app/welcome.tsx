/**
 * Screen 1 of the first-run flow.
 *
 * No sign-up, no permissions request, no "allow notifications" — the app opens straight into
 * content, and the only thing this screen asks for is a tap. That is deliberate: the fastest way
 * to fail Play review with an app like this is to demand something on the first frame.
 */

import { useRouter } from 'expo-router';
import { Heart } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Bulldog } from '@/components/bulldog/Bulldog';
import { HeartButton } from '@/components/ui/HeartButton';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme/ThemeProvider';

export default function Welcome(): React.ReactElement {
  const router = useRouter();
  const theme = useTheme();

  return (
    <Screen scroll={false} contentStyle={styles.screen} testID="screen-welcome">
      <View style={styles.block}>
        <Text variant="label" tone="muted" align="center">
          BULLDOG LIFE
        </Text>
        <Text variant="display" align="center">
          Welcome home
        </Text>
        <Text variant="body" tone="muted" align="center">
          A little dog. A little world. A lot of love.
        </Text>
      </View>

      <Bulldog variant="cream" size={230} showScene={false} />

      <View style={styles.block}>
        <Text variant="small" tone="faint" align="center">
          Everything you do here stays on this phone. No account, no ads, nothing to sign up for.
        </Text>

        <HeartButton
          label="START"
          size={104}
          onPress={() => router.push('/setup/choose')}
          icon={<Heart size={30} color={theme.colors.onAccent} strokeWidth={2} />}
          testID="welcome-start"
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { justifyContent: 'space-between', paddingBottom: 40 },
  block: { alignItems: 'center', gap: 10, alignSelf: 'stretch' },
});
