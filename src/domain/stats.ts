/**
 * Everything the Diary charts and the Profile summary show, derived from the log.
 *
 * Nothing here is stored. Totals and streaks are recomputed from `log_entry` every time they are
 * asked for, so the number on Profile and the bars on Diary are physically incapable of
 * disagreeing — which is the failure mode of every app that caches a streak counter.
 */

import { addDays, daysBetween, toDay, type DayKey } from './dates';
import { CARE_KINDS, type CareKind, type LogEntry, type MoodEntry } from './types';

export type CareTotals = Record<CareKind, number>;

export interface DayCount {
  day: DayKey;
  counts: CareTotals;
  total: number;
}

export interface MoodPoint {
  day: DayKey;
  /** `null` on a day with no check-in. The line chart breaks rather than inventing a value. */
  rating: number | null;
}

function emptyTotals(): CareTotals {
  return { feed: 0, walk: 0, play: 0, rest: 0 };
}

export function totalsByKind(entries: LogEntry[]): CareTotals {
  const totals = emptyTotals();
  for (const entry of entries) totals[entry.kind] += 1;
  return totals;
}

/** One bucket per day in `days`, in that order, including the days with nothing in them. */
export function countsPerDay(entries: LogEntry[], days: DayKey[]): DayCount[] {
  const buckets = new Map<DayKey, CareTotals>();
  for (const day of days) buckets.set(day, emptyTotals());

  for (const entry of entries) {
    const bucket = buckets.get(entry.day);
    if (bucket) bucket[entry.kind] += 1;
  }

  return days.map((day) => {
    const counts = buckets.get(day) ?? emptyTotals();
    return { day, counts, total: CARE_KINDS.reduce((sum, kind) => sum + counts[kind], 0) };
  });
}

/** One point per day in `days`, `null` where the user did not check in. */
export function moodSeries(moods: MoodEntry[], days: DayKey[]): MoodPoint[] {
  const byDay = new Map(moods.map((mood) => [mood.day, mood.rating]));
  return days.map((day) => ({ day, rating: byDay.get(day) ?? null }));
}

/** The distinct days that have at least one care entry, sorted oldest first. */
function activeDays(entries: LogEntry[]): DayKey[] {
  return [...new Set(entries.map((entry) => entry.day))].sort();
}

/**
 * Days in a row up to and including today.
 *
 * Yesterday still counts as a live streak — the day is not over, and a counter that resets at
 * midnight before the user has had a chance to open the app punishes them for sleeping.
 */
export function currentStreak(entries: LogEntry[], today: DayKey = toDay()): number {
  const days = new Set(entries.map((entry) => entry.day));
  if (days.size === 0) return 0;

  let cursor = days.has(today) ? today : addDays(today, -1);
  if (!days.has(cursor)) return 0;

  let streak = 0;
  while (days.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function longestStreak(entries: LogEntry[]): number {
  const days = activeDays(entries);
  if (days.length === 0) return 0;

  let best = 1;
  let run = 1;

  for (let index = 1; index < days.length; index += 1) {
    const previous = days[index - 1];
    const current = days[index];
    if (previous === undefined || current === undefined) continue;

    run = daysBetween(previous, current) === 1 ? run + 1 : 1;
    if (run > best) best = run;
  }

  return best;
}

/** The single number Profile leads with: every care action ever logged. */
export function totalCareActions(entries: LogEntry[]): number {
  return entries.length;
}

/** Average of the mood check-ins in a window, or `null` when there are none. */
export function averageMood(moods: MoodEntry[]): number | null {
  if (moods.length === 0) return null;
  return moods.reduce((sum, mood) => sum + mood.rating, 0) / moods.length;
}
