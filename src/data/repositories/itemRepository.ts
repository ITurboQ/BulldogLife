/**
 * What the user owns, favourites and is wearing.
 *
 * Only per-user state lives here. The items themselves are static content in
 * `src/content/catalog.ts`, so a future release can add twenty hats without a migration, and an
 * item that is removed from the catalog simply stops being joined — its row is harmless.
 *
 * Rows are created on demand: an item nobody has touched has no row, and `all()` returns a map the
 * catalog is joined against.
 */

import type { ItemState } from '@/domain/types';

import { getDatabase } from '../db';

interface ItemRow {
  item_id: string;
  owned: number;
  favorite: number;
  equipped: number;
  acquired_at: string | null;
}

function toState(row: ItemRow): ItemState {
  return {
    itemId: row.item_id,
    owned: row.owned === 1,
    favorite: row.favorite === 1,
    equipped: row.equipped === 1,
    acquiredAt: row.acquired_at,
  };
}

async function ensureRow(itemId: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('INSERT OR IGNORE INTO item_state (item_id) VALUES (?)', itemId);
}

export const itemRepository = {
  async all(): Promise<Map<string, ItemState>> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<ItemRow>(
      'SELECT item_id, owned, favorite, equipped, acquired_at FROM item_state',
    );
    return new Map(rows.map((row) => [row.item_id, toState(row)]));
  },

  async markOwned(itemId: string): Promise<void> {
    const db = await getDatabase();
    await ensureRow(itemId);
    await db.runAsync(
      'UPDATE item_state SET owned = 1, acquired_at = ? WHERE item_id = ?',
      new Date().toISOString(),
      itemId,
    );
  },

  async setFavorite(itemId: string, favorite: boolean): Promise<void> {
    const db = await getDatabase();
    await ensureRow(itemId);
    await db.runAsync(
      'UPDATE item_state SET favorite = ? WHERE item_id = ?',
      favorite ? 1 : 0,
      itemId,
    );
  },

  /**
   * Puts an item on, taking off whatever else was in that slot.
   *
   * The caller passes every item id that shares the slot, because slots are catalog knowledge and
   * this layer deliberately knows nothing about the catalog. Both statements run in one
   * transaction, so there is no instant where the dog is wearing two collars or none.
   */
  async equip(itemId: string, slotSiblings: string[]): Promise<void> {
    const db = await getDatabase();
    await ensureRow(itemId);

    await db.withTransactionAsync(async () => {
      if (slotSiblings.length > 0) {
        const placeholders = slotSiblings.map(() => '?').join(', ');
        await db.runAsync(
          `UPDATE item_state SET equipped = 0 WHERE item_id IN (${placeholders})`,
          ...slotSiblings,
        );
      }
      await db.runAsync('UPDATE item_state SET equipped = 1 WHERE item_id = ?', itemId);
    });
  },

  async unequip(itemId: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('UPDATE item_state SET equipped = 0 WHERE item_id = ?', itemId);
  },
};
