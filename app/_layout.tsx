/**
 * The root of the app.
 *
 * Three things happen here and nowhere else: the theme is established, the bulldog is loaded from
 * the local database, and the splash is held until both are done. Everything below this file can
 * assume all three.
 *
 * The splash is held deliberately: the first decision the app makes — first-run flow or straight
 * to Home — depends on data that has to be read first, and showing the wrong one for two frames
 * reads as a broken app.
 *
 * Fonts are not loaded here. The `expo-font` config plugin copies the six `.ttf` files into the
 * native project at prebuild, so Android has them before the first frame and there is no
 * font-loading state to wait for.
 */

import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { PetProvider, usePet } from '@/features/pet/PetProvider';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';

void SplashScreen.preventAutoHideAsync();

function Chrome(): React.ReactElement {
  const theme = useTheme();
  const { status, error, reload } = usePet();

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(theme.colors.background);
  }, [theme.colors.background]);

  useEffect(() => {
    if (status !== 'loading') void SplashScreen.hideAsync();
  }, [status]);

  if (status === 'error') {
    return <BootError message={error ?? 'Unknown error.'} onRetry={reload} />;
  }

  return (
    <>
      <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.colors.background },
          // A plain cross-fade. The default push animation slides, which fights the soft, flat
          // look of these cards, and a slide is the closest thing to a jump the navigator offers.
          animation: 'fade',
          animationDuration: 200,
        }}
      />
    </>
  );
}

/**
 * The one unrecoverable failure this app has: the local database will not open.
 *
 * Everything lives on the device, so there is no degraded online mode to fall back to. This says
 * so plainly and offers a retry, rather than showing an empty Home screen that would silently lose
 * whatever the user did next.
 */
function BootError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}): React.ReactElement {
  const theme = useTheme();

  return (
    <View style={[styles.boot, { backgroundColor: theme.colors.background }]}>
      <Text variant="h1" align="center">
        Something went wrong
      </Text>
      <Text variant="body" tone="muted" align="center">
        Your bulldog lives in storage on this device, and the app could not open it.
      </Text>
      <Text variant="small" tone="faint" align="center">
        {message}
      </Text>
      <Button label="Try again" onPress={onRetry} fullWidth={false} />
    </View>
  );
}

export default function RootLayout(): React.ReactElement {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ThemeProvider>
          <PetProvider>
            <Chrome />
          </PetProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  boot: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 28 },
});
