import { claimableCount, DAILY_QUESTS, questProgress } from '../quests';
import type { LogEntry, MoodEntry } from '../types';

function on(kind: LogEntry['kind'], id: number): LogEntry {
  return { id, kind, createdAt: '2026-03-10T10:00:00.000Z', day: '2026-03-10' };
}

const mood: MoodEntry = { day: '2026-03-10', rating: 4, createdAt: '2026-03-10T21:00:00.000Z' };

describe('daily quests', () => {
  it('offers the same four every day, with no random selection', () => {
    expect(DAILY_QUESTS).toHaveLength(4);
    expect(DAILY_QUESTS.map((quest) => quest.id)).toEqual([
      'daily-feed',
      'daily-walk',
      'daily-mood',
      'daily-care',
    ]);
  });

  it('starts the day with nothing complete', () => {
    const progress = questProgress([], null, []);
    expect(progress.every((entry) => !entry.complete)).toBe(true);
    expect(claimableCount(progress)).toBe(0);
  });

  it('completes a care quest from the real log', () => {
    const progress = questProgress([on('feed', 1)], null, []);
    const feed = progress.find((entry) => entry.quest.id === 'daily-feed');

    expect(feed?.complete).toBe(true);
    expect(feed?.current).toBe(1);
  });

  it('does not credit the wrong kind of care', () => {
    const progress = questProgress([on('rest', 1), on('rest', 2)], null, []);
    expect(progress.find((entry) => entry.quest.id === 'daily-walk')?.complete).toBe(false);
  });

  it('counts any three actions for the catch-all quest', () => {
    const progress = questProgress([on('feed', 1), on('rest', 2), on('play', 3)], null, []);
    const all = progress.find((entry) => entry.quest.id === 'daily-care');

    expect(all?.current).toBe(3);
    expect(all?.complete).toBe(true);
  });

  it('caps progress at the target so a bar cannot overfill', () => {
    const entries = Array.from({ length: 9 }, (_, index) => on('play', index));
    const all = questProgress(entries, null, []).find((entry) => entry.quest.id === 'daily-care');

    expect(all?.current).toBe(3);
  });

  it('completes the mood quest only once a check-in exists', () => {
    expect(questProgress([], null, []).find((e) => e.quest.id === 'daily-mood')?.complete).toBe(false);
    expect(questProgress([], mood, []).find((e) => e.quest.id === 'daily-mood')?.complete).toBe(true);
  });

  it('stops counting a quest as claimable once it has been claimed', () => {
    const entries = [on('feed', 1)];
    expect(claimableCount(questProgress(entries, null, []))).toBe(1);
    expect(claimableCount(questProgress(entries, null, ['daily-feed']))).toBe(0);
  });
});
