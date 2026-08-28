import {
  CARE_COOLDOWN_MINUTES,
  CARE_REWARD,
  cooldownUntil,
  isOnCooldown,
  levelFromXp,
  levelProgress,
  xpIntoLevel,
  XP_PER_LEVEL,
} from '../economy';
import type { LogEntry } from '../types';

function entry(kind: LogEntry['kind'], iso: string, id = 1): LogEntry {
  return { id, kind, createdAt: iso, day: iso.slice(0, 10) };
}

describe('levels', () => {
  it('starts at level 1 with no xp', () => {
    expect(levelFromXp(0)).toBe(1);
    expect(levelProgress(0)).toBe(0);
  });

  it('levels up on every full bar', () => {
    expect(levelFromXp(XP_PER_LEVEL - 1)).toBe(1);
    expect(levelFromXp(XP_PER_LEVEL)).toBe(2);
    expect(levelFromXp(XP_PER_LEVEL * 3 + 10)).toBe(4);
  });

  it('reports progress through the current level, not overall', () => {
    expect(xpIntoLevel(XP_PER_LEVEL + 30)).toBe(30);
    expect(levelProgress(XP_PER_LEVEL + 50)).toBeCloseTo(0.5);
  });

  // Negative xp cannot happen through the app, but a clamped floor is cheaper than a UI that
  // renders a progress bar backwards if it ever did.
  it('never goes below level 1', () => {
    expect(levelFromXp(-500)).toBe(1);
    expect(levelProgress(-500)).toBe(0);
  });
});

describe('rewards', () => {
  it('pays a fixed amount per action, with no randomness', () => {
    expect(CARE_REWARD.walk).toBe(8);
    expect(CARE_REWARD.rest).toBe(4);

    const runs = new Set(Array.from({ length: 50 }, () => CARE_REWARD.feed));
    expect(runs.size).toBe(1);
  });
});

describe('cooldowns', () => {
  const now = new Date('2026-03-04T12:00:00.000Z');

  it('is available when the kind has never been used', () => {
    expect(cooldownUntil([], 'feed')).toBeNull();
    expect(isOnCooldown(null, now)).toBe(false);
  });

  it('cools down from the most recent entry of that kind only', () => {
    const entries = [
      entry('feed', '2026-03-04T11:00:00.000Z', 1),
      entry('feed', '2026-03-04T11:50:00.000Z', 2),
      entry('walk', '2026-03-04T09:00:00.000Z', 3),
    ];

    const until = cooldownUntil(entries, 'feed');
    expect(until).toBe('2026-03-04T12:20:00.000Z');
    expect(isOnCooldown(until, now)).toBe(true);

    // The walk is well past its window even though a feed is not.
    expect(isOnCooldown(cooldownUntil(entries, 'walk'), now)).toBe(false);
  });

  it('expires exactly one cooldown after the action', () => {
    const at = new Date(now.getTime() - CARE_COOLDOWN_MINUTES * 60000);
    const until = cooldownUntil([entry('play', at.toISOString())], 'play');
    expect(isOnCooldown(until, now)).toBe(false);
  });

  it('ignores entries of other kinds entirely', () => {
    const entries = [entry('rest', '2026-03-04T11:59:00.000Z')];
    expect(cooldownUntil(entries, 'feed')).toBeNull();
  });
});
