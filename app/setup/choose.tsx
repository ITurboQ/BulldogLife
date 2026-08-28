/**
 * Screen 2 of the first-run flow: pick a coat.
 *
 * Six original variants, drawn by the same component that draws the dog on Home, so what you pick
 * is exactly what you get. No third-party breed art anywhere in this project — every pixel of the
 * animal is generated from `src/components/bulldog/geometry.ts`.
 */

import { useRouter } from 'expo-router';
import { Check } from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Bulldog } from '@/components/bulldog/Bulldog';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PressableScale } from '@/components/ui/motion';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { useLayout } from '@/hooks/useLayout';
import { coatVariants } from '@/theme/itemPalette';
import { useTheme } from '@/theme/ThemeProvider';

export default function ChooseCoat(): React.ReactElement {
  const router = useRouter();
  const theme = useTheme();
  const { contentWidth, isTablet } = useLayout();
  const [selected, setSelected] = useState(coatVariants[0]!.id);

  const columns = isTablet ? 3 : 2;
  const gap = theme.spacing.md;
  const tileWidth = (contentWidth - gap * (columns - 1)) / columns;

  return (
    <Screen testID="screen-choose">
      <View style={styles.header}>
        <Text variant="h1">Choose your bulldog</Text>
        <Text variant="body" tone="muted">
          Six coats, all of them equally good at sitting on your sofa.
        </Text>
      </View>

      <View style={[styles.grid, { gap }]}>
        {coatVariants.map((variant) => {
          const isSelected = variant.id === selected;

          return (
            <PressableScale
              key={variant.id}
              onPress={() => setSelected(variant.id)}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={variant.name}
              testID={`coat-${variant.id}`}
              style={{ width: tileWidth }}
            >
              <Card variant={isSelected ? 'accent' : 'plain'} padding="sm" style={styles.tile}>
                <Bulldog
                  variant={variant.id}
                  size={tileWidth - theme.spacing.xl}
                  showScene={false}
                  breathing={false}
                />
                <View style={styles.tileLabel}>
                  <Text variant="smallStrong">{variant.name}</Text>
                  {isSelected && <Check size={15} color={theme.colors.accentDeep} strokeWidth={3} />}
                </View>
              </Card>
            </PressableScale>
          );
        })}
      </View>

      <Button
        label="This one"
        onPress={() => router.push({ pathname: '/setup/name', params: { variant: selected } })}
        style={styles.next}
        testID="choose-next"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: 6, marginBottom: 18 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  tile: { alignItems: 'center', gap: 6 },
  tileLabel: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  next: { marginTop: 22 },
});
