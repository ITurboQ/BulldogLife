/**
 * Diary — the two charts, filled entirely by what the user has actually done.
 *
 * Nothing here is seeded. A fresh install shows empty states with the action that fills them, and
 * every bar and point after that came from a heart tap on Home or a check-in on this screen.
 *
 * This is also the screen that proves the loading and error states: it reads its window straight
 * from the repositories through `useAsync` rather than from the provider's cache, so a failure to
 * read the database surfaces as a retry rather than as an empty chart that looks like real data.
 */

import { useRouter } from 'expo-router';
import { CalendarHeart, Heart, NotebookPen } from 'lucide-react-native';
import React, { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BarChart, type Bar } from '@/components/charts/BarChart';
import { LineChart } from '@/components/charts/LineChart';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Screen } from '@/components/ui/Screen';
import { ChartSkeleton, ListEmpty, ListError } from '@/components/ui/states';
import { Text } from '@/components/ui/Text';
import { logRepository } from '@/data/repositories/logRepository';
import { moodRepository } from '@/data/repositories/moodRepository';
import { recentDays, shortDate, toDay, weekdayLabel } from '@/domain/dates';
import { CARE_LABEL } from '@/domain/economy';
import { averageMood, countsPerDay, moodSeries, totalsByKind } from '@/domain/stats';
import { CARE_KINDS, type CareKind, type LogEntry, type MoodEntry } from '@/domain/types';
import { useAsync, useFocusReload } from '@/hooks/useAsync';
import { useLayout } from '@/hooks/useLayout';
import { useTheme } from '@/theme/ThemeProvider';

type Window = 'day' | 'week' | 'month';

const WINDOW_DAYS: Record<Window, number> = { day: 1, week: 7, month: 30 };
const WINDOW_LABEL: Record<Window, string> = { day: 'Day', week: 'Week', month: 'Month' };

interface DiaryData {
  entries: LogEntry[];
  moods: MoodEntry[];
}

export default function Diary(): React.ReactElement {
  const theme = useTheme();
  const router = useRouter();
  const { contentWidth } = useLayout();
  const [window, setWindow] = useState<Window>('week');

  const days = recentDays(WINDOW_DAYS[window]);
  const from = days[0] ?? toDay();

  const load = useCallback(async (): Promise<DiaryData> => {
    const [entries, moods] = await Promise.all([
      logRepository.since(from),
      moodRepository.since(from),
    ]);
    return { entries, moods };
  }, [from]);

  const { data, status, error, reload } = useAsync<DiaryData>(load, [from]);
  useFocusReload(reload);

  // The card's own padding is the only thing between the chart and the screen edge.
  const chartWidth = contentWidth - theme.spacing.base * 2;

  const colorOf: Record<CareKind, string> = {
    feed: theme.colors.feed,
    walk: theme.colors.walk,
    play: theme.colors.play,
    rest: theme.colors.rest,
  };

  return (
    <Screen bottomInset={12} testID="screen-diary">
      <View style={styles.header}>
        <Text variant="h1">Diary</Text>
        <Text variant="body" tone="muted">
          Your own record of looking after them.
        </Text>
      </View>

      <View style={styles.toggle}>
        {(Object.keys(WINDOW_DAYS) as Window[]).map((option) => (
          <Chip
            key={option}
            label={WINDOW_LABEL[option]}
            selected={window === option}
            onPress={() => setWindow(option)}
            testID={`window-${option}`}
          />
        ))}
      </View>

      {status === 'loading' && (
        <View style={styles.section}>
          <ChartSkeleton />
          <ChartSkeleton />
        </View>
      )}

      {status === 'error' && (
        <ListError message={error ?? 'The diary could not be read.'} onRetry={reload} />
      )}

      {status === 'ready' && data && (
        <View style={styles.section}>
          <Card variant="plain" padding="md" style={styles.card}>
            <View style={styles.cardHead}>
              <Text variant="h3">Care</Text>
              <Text variant="small" tone="faint">
                {data.entries.length} action{data.entries.length === 1 ? '' : 's'}
              </Text>
            </View>

            {data.entries.length === 0 ? (
              <ListEmpty
                icon={<Heart size={22} color={theme.colors.accentDeep} strokeWidth={2} />}
                title="No entries yet"
                message="Feed, walk, play or rest on the Home screen and this fills in."
                actionLabel="Go to Home"
                onAction={() => router.push('/(tabs)')}
              />
            ) : (
              <>
                <BarChart bars={buildBars(window, data.entries, days)} width={chartWidth} />
                <View style={styles.legend}>
                  {CARE_KINDS.map((kind) => (
                    <View key={kind} style={styles.legendItem}>
                      <View
                        style={[
                          styles.dot,
                          { backgroundColor: colorOf[kind], borderRadius: theme.radius.pill },
                        ]}
                      />
                      <Text variant="small" tone="muted">
                        {CARE_LABEL[kind]}
                      </Text>
                    </View>
                  ))}
                </View>
              </>
            )}
          </Card>

          <Card variant="plain" padding="md" style={styles.card}>
            <View style={styles.cardHead}>
              <Text variant="h3">Mood</Text>
              {averageMood(data.moods) !== null && (
                <Text variant="small" tone="faint">
                  average {averageMood(data.moods)?.toFixed(1)}
                </Text>
              )}
            </View>

            <MoodSection
              moods={data.moods}
              days={days}
              width={chartWidth}
              onAdd={() => router.push('/mood')}
            />
          </Card>

          <Button
            label="Add mood check-in"
            onPress={() => router.push('/mood')}
            icon={<NotebookPen size={17} color={theme.colors.onAccent} strokeWidth={2} />}
            testID="diary-add-mood"
          />
        </View>
      )}
    </Screen>
  );
}

/**
 * The day window asks a different question from the other two.
 *
 * Over a week or a month you want to know which days were busy, so each bar is a day split by
 * action. Within a single day that would be one lonely bar, so the bars become the four actions
 * themselves — same chart, same colours, the question the window is actually asking.
 */
function buildBars(window: Window, entries: LogEntry[], days: string[]): Bar[] {
  if (window === 'day') {
    const totals = totalsByKind(entries);
    return CARE_KINDS.map((kind) => ({
      key: kind,
      label: CARE_LABEL[kind],
      segments: [{ kind, value: totals[kind] }],
    }));
  }

  return countsPerDay(entries, days).map((bucket) => ({
    key: bucket.day,
    label: window === 'week' ? weekdayLabel(bucket.day) : shortDate(bucket.day),
    segments: CARE_KINDS.map((kind) => ({ kind, value: bucket.counts[kind] })),
  }));
}

/**
 * A line needs two points.
 *
 * With one check-in in the window there is nothing to draw a line between, and a chart with a
 * single dot floating in a grid looks broken rather than sparse — so one reading is shown as a
 * reading instead.
 */
function MoodSection({
  moods,
  days,
  width,
  onAdd,
}: {
  moods: MoodEntry[];
  days: string[];
  width: number;
  onAdd: () => void;
}): React.ReactElement {
  const theme = useTheme();

  if (moods.length === 0) {
    return (
      <ListEmpty
        icon={<CalendarHeart size={22} color={theme.colors.accentDeep} strokeWidth={2} />}
        title="No check-ins yet"
        message="Log how today felt on a scale of one to five hearts."
        actionLabel="Add mood check-in"
        onAction={onAdd}
      />
    );
  }

  if (moods.length === 1) {
    const only = moods[0]!;
    return (
      <View style={styles.single}>
        <Text variant="stat" tone="accent">
          {only.rating}
        </Text>
        <View style={styles.hearts}>
          {[1, 2, 3, 4, 5].map((step) => (
            <Heart
              key={step}
              size={17}
              color={theme.colors.accentDeep}
              strokeWidth={2}
              fill={step <= only.rating ? theme.colors.accent : 'transparent'}
            />
          ))}
        </View>
        <Text variant="small" tone="muted">
          {shortDate(only.day)} — one check-in so far. The line starts at two.
        </Text>
      </View>
    );
  }

  return <LineChart points={toPoints(moods, days)} width={width} />;
}

function toPoints(moods: MoodEntry[], days: string[]): { label: string; value: number | null }[] {
  return moodSeries(moods, days).map((point) => ({
    label: days.length > 10 ? shortDate(point.day) : weekdayLabel(point.day),
    value: point.rating,
  }));
}

const styles = StyleSheet.create({
  header: { gap: 4 },
  toggle: { flexDirection: 'row', gap: 8, marginTop: 16 },
  section: { gap: 14, marginTop: 16 },
  card: { gap: 12 },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, justifyContent: 'center' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 9, height: 9 },
  single: { alignItems: 'center', gap: 6, paddingVertical: 12 },
  hearts: { flexDirection: 'row', gap: 4 },
});
