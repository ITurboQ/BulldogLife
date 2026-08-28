/**
 * Profile: who this dog is, what you have done together, and the settings.
 *
 * The numbers are computed from the care log at read time (`src/domain/stats.ts`), never stored,
 * so they cannot drift away from the charts on the Diary. The log is read here through `useAsync`
 * rather than taken from the provider's cache, which is what gives this screen a real loading and
 * error state instead of a cosmetic one.
 *
 * "Reset everything" is the only destructive action in the app, and the only reason a confirmation
 * dialog exists at all. It is also the app's data-deletion mechanism for the Data Safety form:
 * there is nowhere else the data could be.
 */

import { useRouter } from 'expo-router';
import { Coins, Flame, Moon, Shirt, Smartphone, Star, Sun, Trash2, Trophy } from 'lucide-react-native';
import React, { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Bulldog } from '@/components/bulldog/Bulldog';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { Screen } from '@/components/ui/Screen';
import { ListError, ListSkeleton } from '@/components/ui/states';
import { Text } from '@/components/ui/Text';
import { logRepository } from '@/data/repositories/logRepository';
import { longDate } from '@/domain/dates';
import { CARE_LABEL } from '@/domain/economy';
import { currentStreak, longestStreak, totalsByKind } from '@/domain/stats';
import { CARE_KINDS, type LogEntry } from '@/domain/types';
import { usePet, useEquipped } from '@/features/pet/PetProvider';
import { useAsync, useFocusReload } from '@/hooks/useAsync';
import { useTheme, type ThemePreference } from '@/theme/ThemeProvider';

const THEME_OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export default function Profile(): React.ReactElement {
  const theme = useTheme();
  const router = useRouter();
  const { pet, level, wardrobe, reset } = usePet();
  const equipped = useEquipped();
  const [confirming, setConfirming] = useState(false);

  const load = useCallback(() => logRepository.all(), []);
  const { data, status, error, reload } = useAsync<LogEntry[]>(load, []);
  useFocusReload(reload);

  if (!pet) return <View />;

  const owned = wardrobe.filter((item) => item.owned).length;
  const favorites = wardrobe.filter((item) => item.favorite).length;

  const onReset = async (): Promise<void> => {
    setConfirming(false);
    await reset();
    router.replace('/welcome');
  };

  return (
    <Screen bottomInset={12} testID="screen-profile">
      <View style={styles.identity}>
        <Bulldog variant={pet.variant} size={148} equipped={equipped} showScene={false} />
        <Text variant="h1">{pet.name}</Text>
        <Text variant="small" tone="muted">
          Level {level} — together since {longDate(pet.createdAt)}
        </Text>
      </View>

      <View style={styles.tiles}>
        <StatTile
          icon={<Coins size={17} color={theme.colors.goldDeep} strokeWidth={2} />}
          value={String(pet.coins)}
          label="Love Coins"
        />
        <StatTile
          icon={<Shirt size={17} color={theme.colors.accentDeep} strokeWidth={2} />}
          value={`${owned}/${wardrobe.length}`}
          label="Unlocked"
        />
        <StatTile
          icon={<Star size={17} color={theme.colors.gold} strokeWidth={2} />}
          value={String(favorites)}
          label="Favorites"
        />
      </View>

      {status === 'loading' && (
        <View style={styles.section}>
          <ListSkeleton rows={2} />
        </View>
      )}

      {status === 'error' && (
        <View style={styles.section}>
          <ListError message={error ?? 'Your history could not be read.'} onRetry={reload} />
        </View>
      )}

      {status === 'ready' && data && (
        <View style={styles.section}>
          <Card variant="plain" padding="md" style={styles.card}>
            <Text variant="h3">Care so far</Text>

            {data.length === 0 ? (
              <Text variant="small" tone="muted">
                Nothing logged yet. The first heart tap on Home starts this.
              </Text>
            ) : (
              CARE_KINDS.map((kind) => (
                <View key={kind} style={styles.row}>
                  <Text variant="body" tone="muted">
                    {CARE_LABEL[kind]}
                  </Text>
                  <Text variant="bodyStrong">{totalsByKind(data)[kind]}</Text>
                </View>
              ))
            )}
          </Card>

          <View style={styles.tiles}>
            <StatTile
              icon={<Flame size={17} color={theme.colors.accentDeep} strokeWidth={2} />}
              value={String(currentStreak(data))}
              label="Day streak"
            />
            <StatTile
              icon={<Trophy size={17} color={theme.colors.goldDeep} strokeWidth={2} />}
              value={String(longestStreak(data))}
              label="Longest"
            />
            <StatTile
              icon={<Star size={17} color={theme.colors.accentDeep} strokeWidth={2} />}
              value={String(data.length)}
              label="Total care"
            />
          </View>
        </View>
      )}

      <Card variant="plain" padding="md" style={[styles.card, styles.section]}>
        <Text variant="h3">Appearance</Text>
        <View style={styles.themeRow}>
          {THEME_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              selected={theme.preference === option.value}
              onPress={() => theme.setPreference(option.value)}
              icon={
                option.value === 'system' ? (
                  <Smartphone size={13} color={iconTone(theme, option.value)} strokeWidth={2} />
                ) : option.value === 'light' ? (
                  <Sun size={13} color={iconTone(theme, option.value)} strokeWidth={2} />
                ) : (
                  <Moon size={13} color={iconTone(theme, option.value)} strokeWidth={2} />
                )
              }
              testID={`theme-${option.value}`}
            />
          ))}
        </View>
      </Card>

      <Card variant="plain" padding="md" style={[styles.card, styles.section]}>
        <Text variant="h3">Your data</Text>
        <Text variant="small" tone="muted">
          Everything in this app is stored on this phone and nowhere else. There is no account, no
          sync and no analytics — the release build does not even have permission to use the
          network.
        </Text>
        <Button
          label="Reset everything"
          variant="danger"
          onPress={() => setConfirming(true)}
          icon={<Trash2 size={16} color={theme.colors.danger} strokeWidth={2} />}
          testID="profile-reset"
        />
      </Card>

      <ConfirmSheet
        visible={confirming}
        title="Reset everything?"
        message={`${pet.name}, every care entry, every mood check-in and everything in the wardrobe will be erased from this phone. This cannot be undone.`}
        confirmLabel="Erase it all"
        onConfirm={() => void onReset()}
        onCancel={() => setConfirming(false)}
      />
    </Screen>
  );
}

function iconTone(theme: ReturnType<typeof useTheme>, value: ThemePreference): string {
  return theme.preference === value ? theme.colors.onAccent : theme.colors.textMuted;
}

function StatTile({
  icon,
  value,
  label,
}: {
  icon: React.ReactNode;
  value: string;
  label: string;
}): React.ReactElement {
  return (
    <Card variant="sunken" padding="sm" style={styles.tile}>
      {icon}
      <Text variant="h3">{value}</Text>
      <Text variant="small" tone="muted">
        {label}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  identity: { alignItems: 'center', gap: 4 },
  tiles: { flexDirection: 'row', gap: 10, marginTop: 16 },
  tile: { flexGrow: 1, flexBasis: 0, alignItems: 'center', gap: 3 },
  section: { marginTop: 16, gap: 12 },
  card: { gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  themeRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
});
