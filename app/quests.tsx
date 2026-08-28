/**
 * Daily quests.
 *
 * Four fixed checklist items, completion measured against today's real care log — a quest cannot
 * be ticked by anything except doing the thing. The reward is collected by hand, so the coin
 * balance never moves on its own.
 *
 * No streak pressure, no expiring timers, no "come back in 4 hours". Missing a day costs nothing
 * but the ten coins, which is the difference between a cozy app and a nagging one.
 */

import { useRouter } from 'expo-router';
import { ArrowLeft, Check, Coins } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Progress } from '@/components/ui/Progress';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { usePet } from '@/features/pet/PetProvider';
import { useTheme } from '@/theme/ThemeProvider';

export default function Quests(): React.ReactElement {
  const theme = useTheme();
  const router = useRouter();
  const { quests, claimQuest } = usePet();

  return (
    <Screen testID="screen-quests">
      <View style={styles.header}>
        <Button
          label="Back"
          variant="ghost"
          fullWidth={false}
          onPress={() => router.back()}
          icon={<ArrowLeft size={17} color={theme.colors.textMuted} strokeWidth={2} />}
          style={styles.back}
        />
        <Text variant="h1">Today</Text>
        <Text variant="body" tone="muted">
          Four small things. They reset tomorrow, and nothing is lost if you skip one.
        </Text>
      </View>

      <View style={styles.list}>
        {quests.map((entry) => (
          <Card
            key={entry.quest.id}
            variant={entry.claimed ? 'sunken' : 'plain'}
            padding="md"
            style={styles.quest}
          >
            <View style={styles.questHead}>
              <View style={styles.questText}>
                <Text variant="h3">{entry.quest.title}</Text>
                <Text variant="small" tone="muted">
                  {entry.quest.description}
                </Text>
              </View>

              <View style={styles.reward}>
                <Coins size={15} color={theme.colors.goldDeep} strokeWidth={2} />
                <Text variant="smallStrong" tone="gold">
                  {entry.quest.reward}
                </Text>
              </View>
            </View>

            <Progress
              value={entry.target === 0 ? 0 : entry.current / entry.target}
              tone={entry.complete ? 'success' : 'accent'}
            />

            <View style={styles.questFoot}>
              <Text variant="small" tone="faint">
                {entry.current} of {entry.target}
              </Text>

              {entry.claimed ? (
                <View style={styles.done}>
                  <Check size={15} color={theme.colors.success} strokeWidth={3} />
                  <Text variant="smallStrong" tone="success">
                    Collected
                  </Text>
                </View>
              ) : (
                <Button
                  label={entry.complete ? 'Collect' : 'Not yet'}
                  variant={entry.complete ? 'primary' : 'secondary'}
                  disabled={!entry.complete}
                  fullWidth={false}
                  onPress={() => void claimQuest(entry.quest.id)}
                  testID={`claim-${entry.quest.id}`}
                />
              )}
            </View>
          </Card>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: 4 },
  back: { alignSelf: 'flex-start', paddingHorizontal: 0, marginBottom: 6 },
  list: { gap: 12, marginTop: 18 },
  quest: { gap: 12 },
  questHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  questText: { flexShrink: 1, flexGrow: 1, gap: 2 },
  reward: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  questFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  done: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
