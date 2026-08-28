/**
 * The daily checklist.
 *
 * Four fixed quests, the same four every day. They are deliberately not randomised and not
 * escalating: this is a calm app, and a checklist that reshuffles itself turns "look after your
 * dog" into "find out what the app wants today". Completion is measured against the real log, so
 * a quest cannot be ticked by anything except actually doing the thing.
 *
 * Only the claim is stored. If the reward were credited automatically the user would never see it
 * happen, and a coin balance that moves on its own is a coin balance nobody trusts.
 */

import { CARE_LABEL } from './economy';
import type { LogEntry, MoodEntry, Quest, QuestProgress } from './types';

export const QUEST_REWARD = 10;

export const DAILY_QUESTS: readonly Quest[] = [
  {
    id: 'daily-feed',
    title: 'Breakfast',
    description: 'Feed your bulldog once today.',
    reward: QUEST_REWARD,
    goal: { type: 'care', kind: 'feed', count: 1 },
  },
  {
    id: 'daily-walk',
    title: 'Round the block',
    description: 'Take one walk together today.',
    reward: QUEST_REWARD,
    goal: { type: 'care', kind: 'walk', count: 1 },
  },
  {
    id: 'daily-mood',
    title: 'How was today',
    description: 'Log a mood check-in in the Diary.',
    reward: QUEST_REWARD,
    goal: { type: 'mood' },
  },
  {
    id: 'daily-care',
    title: 'A full day',
    description: 'Do any three care actions today.',
    reward: QUEST_REWARD,
    goal: { type: 'careAny', count: 3 },
  },
] as const;

export function questProgress(
  todayEntries: LogEntry[],
  todayMood: MoodEntry | null,
  claimedIds: string[],
  quests: readonly Quest[] = DAILY_QUESTS,
): QuestProgress[] {
  const claimed = new Set(claimedIds);

  return quests.map((quest) => {
    let current = 0;
    let target = 1;

    // Bound to a const first: TypeScript narrows a discriminated union through a local, not
    // through a repeated `quest.goal.…` property access.
    const goal = quest.goal;

    switch (goal.type) {
      case 'care':
        target = goal.count;
        current = todayEntries.filter((entry) => entry.kind === goal.kind).length;
        break;
      case 'careAny':
        target = goal.count;
        current = todayEntries.length;
        break;
      case 'mood':
        target = 1;
        current = todayMood ? 1 : 0;
        break;
    }

    return {
      quest,
      current: Math.min(current, target),
      target,
      complete: current >= target,
      claimed: claimed.has(quest.id),
    };
  });
}

/** Coins waiting to be collected — the badge Home puts on the Quests link. */
export function claimableCount(progress: QuestProgress[]): number {
  return progress.filter((entry) => entry.complete && !entry.claimed).length;
}

/** "Feed your bulldog once today" needs the action's own label when shown next to a care button. */
export function questActionLabel(quest: Quest): string | null {
  return quest.goal.type === 'care' ? CARE_LABEL[quest.goal.kind] : null;
}
