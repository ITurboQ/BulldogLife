/**
 * Which daily quests have had their reward collected.
 *
 * Completion is not stored — it is recomputed from today's log every time the screen opens, so a
 * quest cannot be "complete" in the database while the log that proves it has been reset. The only
 * fact worth persisting is that the coins were already handed over, and the primary key on
 * (day, quest_id) is what makes claiming twice impossible rather than merely unlikely.
 */

import { getDatabase } from '../db';

export const questRepository = {
  async claimedFor(day: string): Promise<string[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{ quest_id: string }>(
      'SELECT quest_id FROM quest_state WHERE day = ?',
      day,
    );
    return rows.map((row) => row.quest_id);
  },

  /**
   * Records a claim. Returns false when this quest was already claimed today, which is the signal
   * the caller uses to decide whether to pay out — so a double tap costs nothing.
   */
  async claim(day: string, questId: string): Promise<boolean> {
    const db = await getDatabase();
    const result = await db.runAsync(
      'INSERT OR IGNORE INTO quest_state (day, quest_id, claimed_at) VALUES (?, ?, ?)',
      day,
      questId,
      new Date().toISOString(),
    );
    return result.changes > 0;
  },
};
