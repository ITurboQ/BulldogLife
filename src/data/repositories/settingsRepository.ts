/**
 * Key/value settings: the theme preference and the first-run flag.
 *
 * Small enough that a table with two columns beats a second storage engine — there is no
 * AsyncStorage in this project, so there is exactly one place data lives.
 */

import { getDatabase } from '../db';

const ONBOARDED_KEY = 'onboarding.complete';

export const settingsRepository = {
  async get(key: string): Promise<string | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{ value: string }>(
      'SELECT value FROM settings WHERE key = ?',
      key,
    );
    return row?.value ?? null;
  },

  async set(key: string, value: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
      key,
      value,
    );
  },

  /**
   * Whether the first-run flow has been completed.
   *
   * Deliberately a separate flag rather than "does a pet row exist": the flow ends by writing the
   * pet, and if the app were killed between choosing a coat and typing a name, a pet-row check
   * would drop the user onto a Home screen for a dog they never named.
   */
  async isOnboarded(): Promise<boolean> {
    return (await this.get(ONBOARDED_KEY)) === 'true';
  },

  async setOnboarded(): Promise<void> {
    await this.set(ONBOARDED_KEY, 'true');
  },
};
