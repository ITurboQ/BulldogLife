/**
 * Home.
 *
 * The dog, its level and coins, and the four heart actions. Every tap does three things: plays a
 * short state change on the animal, writes a timestamped row to the care log, and pays Love Coins.
 * Nothing here is decorative — the bars on the Diary and the totals on Profile are made of exactly
 * these taps.
 *
 * The clock ticks once a minute purely so the cooldown captions stay honest. Anything faster would
 * re-render the whole screen for no visible difference.
 */

import { useRouter } from 'expo-router';
import { Bone, Coins, Flame, Footprints, ListChecks, Moon, PawPrint } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Bulldog } from '@/components/bulldog/Bulldog';
import { Card } from '@/components/ui/Card';
import { HeartButton } from '@/components/ui/HeartButton';
import { PressableScale } from '@/components/ui/motion';
import { Progress } from '@/components/ui/Progress';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { usePet, useEquipped } from '@/features/pet/PetProvider';
import { minutesUntil } from '@/domain/dates';
import {
  CARE_LABEL,
  CARE_REACTION,
  CARE_REWARD,
  isOnCooldown,
  levelProgress,
  XP_PER_LEVEL,
  xpIntoLevel,
} from '@/domain/economy';
import { claimableCount } from '@/domain/quests';
import { CARE_KINDS, type CareKind } from '@/domain/types';
import { useTheme } from '@/theme/ThemeProvider';

/** How long the dog keeps reacting to what you just did. */
const REACTION_MS = 2600;

export default function Home(): React.ReactElement {
  const theme = useTheme();
  const router = useRouter();
  const { pet, entries, care, cooldowns, level, streak, quests } = usePet();
  const equipped = useEquipped();

  const [reaction, setReaction] = useState<CareKind | null>(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!reaction) return;
    const timer = setTimeout(() => setReaction(null), REACTION_MS);
    return () => clearTimeout(timer);
  }, [reaction]);

  if (!pet) return <View />;

  const icons: Record<CareKind, React.ReactElement> = {
    feed: <Bone size={26} color={theme.colors.onAccent} strokeWidth={2} />,
    walk: <Footprints size={26} color={theme.colors.onAccent} strokeWidth={2} />,
    play: <PawPrint size={26} color={theme.colors.onAccent} strokeWidth={2} />,
    rest: <Moon size={26} color={theme.colors.onAccent} strokeWidth={2} />,
  };

  const onCare = async (kind: CareKind): Promise<void> => {
    const done = await care(kind);
    if (done) {
      setReaction(kind);
      setNow(new Date());
    }
  };

  const waiting = claimableCount(quests);
  const status = reaction ? `${pet.name} is ${CARE_REACTION[reaction]}` : 'Everything is calm';

  return (
    <Screen bottomInset={12} testID="screen-home">
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text variant="label" tone="muted">
            LEVEL {level}
          </Text>
          <Text variant="h1">{pet.name}</Text>
        </View>

        <Card variant="accent" padding="sm" style={styles.coins}>
          <Coins size={17} color={theme.colors.goldDeep} strokeWidth={2} />
          <Text variant="bodyStrong" tone="gold">
            {pet.coins}
          </Text>
        </Card>
      </View>

      <View style={styles.stage}>
        <Bulldog
          variant={pet.variant}
          size={272}
          equipped={equipped}
          reaction={reaction}
          testID="home-bulldog"
        />
        <Text variant="small" tone="muted" align="center">
          {status}
        </Text>
      </View>

      <Card variant="plain" padding="md" style={styles.levelCard}>
        <View style={styles.levelRow}>
          <Text variant="smallStrong">Level {level}</Text>
          <Text variant="small" tone="faint">
            {xpIntoLevel(pet.xp)} / {XP_PER_LEVEL}
          </Text>
        </View>
        <Progress value={levelProgress(pet.xp)} />
      </Card>

      <View style={styles.linkRow}>
        <Card variant="sunken" padding="sm" style={styles.streak}>
          <Flame size={17} color={theme.colors.accentDeep} strokeWidth={2} />
          <Text variant="smallStrong">
            {streak} day{streak === 1 ? '' : 's'} in a row
          </Text>
        </Card>

        <PressableScale
          onPress={() => router.push('/quests')}
          accessibilityRole="button"
          accessibilityLabel="Daily quests"
          testID="home-quests"
          style={styles.questLink}
        >
          <Card variant={waiting > 0 ? 'accent' : 'sunken'} padding="sm" style={styles.streak}>
            <ListChecks size={17} color={theme.colors.accentDeep} strokeWidth={2} />
            <Text variant="smallStrong">
              {waiting > 0 ? `${waiting} to collect` : 'Daily quests'}
            </Text>
          </Card>
        </PressableScale>
      </View>

      {entries.length === 0 && (
        <Card variant="accent" padding="md" style={styles.hint}>
          <Text variant="bodyStrong" align="center">
            Say hello to {pet.name} with your first heart tap.
          </Text>
          <Text variant="small" tone="muted" align="center">
            Every tap is logged, and the Diary turns it into your charts.
          </Text>
        </Card>
      )}

      <View style={styles.actions}>
        {CARE_KINDS.map((kind) => {
          const until = cooldowns[kind];
          const cooling = isOnCooldown(until, now);
          const minutes = until ? minutesUntil(until, now) : 0;

          return (
            <HeartButton
              key={kind}
              label={CARE_LABEL[kind]}
              icon={icons[kind]}
              caption={cooling ? `in ${minutes} min` : `+${CARE_REWARD[kind]}`}
              disabled={cooling}
              onPress={() => void onCare(kind)}
              testID={`care-${kind}`}
            />
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  headerText: { gap: 2 },
  coins: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stage: { alignItems: 'center', gap: 4, marginTop: 4 },
  levelCard: { gap: 8, marginTop: 10 },
  levelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  linkRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 7, justifyContent: 'center' },
  questLink: { flexGrow: 1 },
  hint: { gap: 4, marginTop: 14 },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
    gap: 6,
  },
});
