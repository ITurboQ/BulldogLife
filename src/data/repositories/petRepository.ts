/**
 * The bulldog itself: name, coat, coins, xp.
 *
 * A single row with `id = 1`, enforced by a CHECK constraint rather than by everyone remembering
 * to pass the same id. There is one dog.
 */

import type { Pet } from '@/domain/types';

import { getDatabase } from '../db';

interface PetRow {
  name: string;
  variant: string;
  created_at: string;
  coins: number;
  xp: number;
}

function toPet(row: PetRow): Pet {
  return {
    name: row.name,
    variant: row.variant,
    createdAt: row.created_at,
    coins: row.coins,
    xp: row.xp,
  };
}

export const petRepository = {
  async get(): Promise<Pet | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<PetRow>(
      'SELECT name, variant, created_at, coins, xp FROM pet WHERE id = 1',
    );
    return row ? toPet(row) : null;
  },

  async create(name: string, variant: string): Promise<Pet> {
    const db = await getDatabase();
    const createdAt = new Date().toISOString();

    await db.runAsync(
      `INSERT INTO pet (id, name, variant, created_at, coins, xp) VALUES (1, ?, ?, ?, 0, 0)
       ON CONFLICT(id) DO UPDATE SET name = excluded.name, variant = excluded.variant`,
      name,
      variant,
      createdAt,
    );

    return { name, variant, createdAt, coins: 0, xp: 0 };
  },

  /** Credits coins and xp together — every reward in the app moves both. */
  async reward(coins: number, xp: number): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('UPDATE pet SET coins = coins + ?, xp = xp + ? WHERE id = 1', coins, xp);
  },

  /**
   * Spends coins, refusing to go negative.
   *
   * The balance check is inside the UPDATE's WHERE clause rather than a read followed by a write,
   * so two purchases racing each other cannot both pass a balance check that only one of them can
   * afford. Returns whether the spend happened.
   */
  async spend(coins: number): Promise<boolean> {
    const db = await getDatabase();
    const result = await db.runAsync(
      'UPDATE pet SET coins = coins - ? WHERE id = 1 AND coins >= ?',
      coins,
      coins,
    );
    return result.changes > 0;
  },
};
