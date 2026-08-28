/**
 * The mood check-in.
 *
 * A 1-5 scale drawn as five hearts. This is the one place hearts are used as something other than
 * a button, and it is the rating control itself rather than decoration — which also keeps the app
 * off emoji, since a row of faces is the obvious alternative and the brief bans it.
 *
 * One reading per day: opening this again edits today's answer instead of adding a second point.
 */

import { useRouter } from 'expo-router';
import { Heart } from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PressableScale } from '@/components/ui/motion';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { shortDate, toDay } from '@/domain/dates';
import { usePet } from '@/features/pet/PetProvider';
import { useTheme } from '@/theme/ThemeProvider';

const SCALE = [1, 2, 3, 4, 5] as const;

/** Words rather than faces. Five is not "perfect" — it is a good day, which is a reachable thing. */
const DESCRIPTION: Record<number, string> = {
  1: 'A hard day.',
  2: 'Not the best one.',
  3: 'An ordinary day.',
  4: 'A good day.',
  5: 'One of the better ones.',
};

export default function Mood(): React.ReactElement {
  const theme = useTheme();
  const router = useRouter();
  const { todayMood, setMood } = usePet();

  const [rating, setRating] = useState<number>(todayMood?.rating ?? 3);
  const [saving, setSaving] = useState(false);

  const save = async (): Promise<void> => {
    if (saving) return;
    setSaving(true);
    await setMood(rating);
    router.back();
  };

  return (
    <Screen scroll={false} contentStyle={styles.screen} testID="screen-mood">
      <View style={styles.header}>
        <Text variant="label" tone="muted">
          {shortDate(toDay()).toUpperCase()}
        </Text>
        <Text variant="h1" align="center">
          How was today?
        </Text>
        <Text variant="body" tone="muted" align="center">
          {todayMood
            ? 'You already checked in today. Changing this replaces it.'
            : 'One reading a day. It becomes the line on your Diary.'}
        </Text>
      </View>

      <Card variant="plain" padding="lg" style={styles.card}>
        <View style={styles.scale}>
          {SCALE.map((step) => (
            <PressableScale
              key={step}
              onPress={() => setRating(step)}
              accessibilityRole="radio"
              accessibilityState={{ selected: rating === step }}
              accessibilityLabel={`${step} out of 5`}
              testID={`mood-${step}`}
              style={styles.heart}
            >
              <Heart
                size={40}
                color={theme.colors.accentDeep}
                strokeWidth={2}
                fill={step <= rating ? theme.colors.accent : 'transparent'}
              />
            </PressableScale>
          ))}
        </View>

        <Text variant="h3" align="center">
          {DESCRIPTION[rating]}
        </Text>
      </Card>

      <View style={styles.actions}>
        <Button label="Save check-in" onPress={() => void save()} testID="mood-save" />
        <Button label="Not now" variant="ghost" onPress={() => router.back()} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { justifyContent: 'center', gap: 22 },
  header: { alignItems: 'center', gap: 6 },
  card: { gap: 18 },
  scale: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  heart: { padding: 4 },
  actions: { gap: 8 },
});
