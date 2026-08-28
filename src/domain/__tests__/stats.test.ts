import { recentDays } from '../dates';
import {
  averageMood,
  countsPerDay,
  currentStreak,
  longestStreak,
  moodSeries,
  totalsByKind,
} from '../stats';
import type { LogEntry, MoodEntry } from '../types';

let nextId = 1;

function on(day: string, kind: LogEntry['kind']): LogEntry {
  nextId += 1;
  return { id: nextId, kind, createdAt: `${day}T10:00:00.000Z`, day };
}

function mood(day: string, rating: number): MoodEntry {
  return { day, rating, createdAt: `${day}T21:00:00.000Z` };
}

describe('totals', () => {
  it('counts each kind and leaves the untouched ones at zero', () => {
    const totals = totalsByKind([on('2026-03-01', 'feed'), on('2026-03-01', 'feed'), on('2026-03-02', 'walk')]);
    expect(totals).toEqual({ feed: 2, walk: 1, play: 0, rest: 0 });
  });

  it('is zero for an empty log rather than undefined', () => {
    expect(totalsByKind([])).toEqual({ feed: 0, walk: 0, play: 0, rest: 0 });
  });
});

describe('countsPerDay', () => {
  const days = ['2026-03-01', '2026-03-02', '2026-03-03'];

  it('returns a bucket for every requested day, including the empty ones', () => {
    const buckets = countsPerDay([on('2026-03-02', 'play')], days);

    expect(buckets.map((bucket) => bucket.day)).toEqual(days);
    expect(buckets[0]?.total).toBe(0);
    expect(buckets[1]?.total).toBe(1);
    expect(buckets[1]?.counts.play).toBe(1);
  });

  // A chart that silently included yesterday's data in "this week" would be wrong in the one way
  // nobody would notice.
  it('drops entries outside the window', () => {
    const buckets = countsPerDay([on('2026-02-27', 'feed')], days);
    expect(buckets.reduce((sum, bucket) => sum + bucket.total, 0)).toBe(0);
  });
});

describe('streaks', () => {
  const today = '2026-03-10';

  it('is zero with nothing logged', () => {
    expect(currentStreak([], today)).toBe(0);
    expect(longestStreak([])).toBe(0);
  });

  it('counts consecutive days up to today', () => {
    const entries = [on('2026-03-08', 'feed'), on('2026-03-09', 'walk'), on('2026-03-10', 'play')];
    expect(currentStreak(entries, today)).toBe(3);
  });

  /*
   * The day is not over. A streak that resets at midnight punishes someone for being asleep, so
   * yesterday still counts as live until today ends.
   */
  it('keeps the streak alive on a day that has not been logged yet', () => {
    const entries = [on('2026-03-08', 'feed'), on('2026-03-09', 'walk')];
    expect(currentStreak(entries, today)).toBe(2);
  });

  it('breaks after a missed day', () => {
    const entries = [on('2026-03-05', 'feed'), on('2026-03-06', 'feed'), on('2026-03-10', 'feed')];
    expect(currentStreak(entries, today)).toBe(1);
  });

  it('finds the longest run anywhere in the history', () => {
    const entries = [
      on('2026-03-01', 'feed'),
      on('2026-03-02', 'feed'),
      on('2026-03-03', 'feed'),
      on('2026-03-07', 'feed'),
    ];
    expect(longestStreak(entries)).toBe(3);
  });

  it('does not count two entries on the same day twice', () => {
    const entries = [on('2026-03-10', 'feed'), on('2026-03-10', 'walk'), on('2026-03-10', 'rest')];
    expect(currentStreak(entries, today)).toBe(1);
    expect(longestStreak(entries)).toBe(1);
  });
});

describe('mood', () => {
  it('leaves days without a check-in null so the line breaks', () => {
    const days = ['2026-03-01', '2026-03-02', '2026-03-03'];
    const series = moodSeries([mood('2026-03-01', 4), mood('2026-03-03', 2)], days);

    expect(series.map((point) => point.rating)).toEqual([4, null, 2]);
  });

  it('averages only the days that were logged', () => {
    expect(averageMood([mood('2026-03-01', 5), mood('2026-03-02', 3)])).toBe(4);
    expect(averageMood([])).toBeNull();
  });
});

describe('recentDays', () => {
  it('ends on today and runs oldest first', () => {
    expect(recentDays(3, '2026-03-10')).toEqual(['2026-03-08', '2026-03-09', '2026-03-10']);
  });
});
