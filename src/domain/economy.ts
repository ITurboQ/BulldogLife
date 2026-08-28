/**
 * The rules of the game, as pure functions. See PLAN.md §5.1.
 *
 * There is no randomness anywhere in this file, and that is deliberate: a reward the user cannot
 * predict is a loot mechanic, and a loot mechanic drags a cozy pet app into Play's gambling policy
 * for no gameplay benefit at all. Every payout here is a constant.
 */

import type { CareKind, LogEntry } from './types';

/** Love Coins per care action. Walking pays most because it is the one that takes real minutes. */
export const CARE_REWARD: Record<CareKind, number> = {
  feed: 6,
  walk: 8,
  play: 7,
  rest: 4,
};

export const XP_PER_ACTION = 10;
export const XP_PER_LEVEL = 100;

/**
 * How long a given action stays unavailable after it is used.
 *
 * Without this, the economy is a tap-counter and the Diary charts measure nothing but enthusiasm.
 * Thirty minutes is short enough that a normal day of checking in still fills every bar, and long
 * enough that the charts describe a habit. It is never presented as something to pay to skip —
 * there is nothing to pay with.
 */
export const CARE_COOLDOWN_MINUTES = 30;

export const CARE_LABEL: Record<CareKind, string> = {
  feed: 'FEED',
  walk: 'WALK',
  play: 'PLAY',
  rest: 'REST',
};

/** What the dog is doing right after each action — the state change Home shows. */
export const CARE_REACTION: Record<CareKind, string> = {
  feed: 'happily fed',
  walk: 'back from a walk',
  play: 'played out',
  rest: 'napping',
};

export function levelFromXp(xp: number): number {
  return Math.floor(Math.max(0, xp) / XP_PER_LEVEL) + 1;
}

/** How far through the current level, 0 to 1. Drives the progress bar on Home. */
export function levelProgress(xp: number): number {
  return (Math.max(0, xp) % XP_PER_LEVEL) / XP_PER_LEVEL;
}

export function xpIntoLevel(xp: number): number {
  return Math.max(0, xp) % XP_PER_LEVEL;
}

/**
 * When each kind of care becomes available again.
 *
 * Takes the most recent entry per kind rather than a stored timer, so a cooldown cannot survive a
 * data reset or drift away from the log the charts draw.
 */
export function cooldownUntil(entries: LogEntry[], kind: CareKind): string | null {
  let latest: number | null = null;

  for (const entry of entries) {
    if (entry.kind !== kind) continue;
    const time = new Date(entry.createdAt).getTime();
    if (latest === null || time > latest) latest = time;
  }

  if (latest === null) return null;
  return new Date(latest + CARE_COOLDOWN_MINUTES * 60000).toISOString();
}

export function isOnCooldown(until: string | null, now: Date = new Date()): boolean {
  return until !== null && new Date(until).getTime() > now.getTime();
}
