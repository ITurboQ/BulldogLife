/**
 * Daily mood check-ins — the data behind the Diary's line chart.
 *
 * One reading per calendar day, keyed by the day itself, so checking in twice corrects today's
 * answer rather than adding a second point. The chart is about how the days went, not how many
 * times the button was pressed.
 */

import type { MoodEntry } from '@/domain/types';

import { getDatabase } from '../db';

interface MoodRow {
  day: string;
  rating: number;
  created_at: string;
}

function toEntry(row: MoodRow): MoodEntry {
  return { day: row.day, rating: row.rating, createdAt: row.created_at };
}

export const moodRepository = {
  async set(day: string, rating: number): Promise<MoodEntry> {
    const db = await getDatabase();
    const createdAt = new Date().toISOString();
    // Clamp rather than trust: the picker only offers 1-5, but the column should not depend on
    // the picker still being the only caller a year from now.
    const clamped = Math.min(5, Math.max(1, Math.round(rating)));

    await db.runAsync(
      `INSERT INTO mood_entry (day, rating, created_at) VALUES (?, ?, ?)
       ON CONFLICT(day) DO UPDATE SET rating = excluded.rating, created_at = excluded.created_at`,
      day,
      clamped,
      createdAt,
    );

    return { day, rating: clamped, createdAt };
  },

  async forDay(day: string): Promise<MoodEntry | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<MoodRow>(
      'SELECT day, rating, created_at FROM mood_entry WHERE day = ?',
      day,
    );
    return row ? toEntry(row) : null;
  },

  async since(day: string): Promise<MoodEntry[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<MoodRow>(
      'SELECT day, rating, created_at FROM mood_entry WHERE day >= ? ORDER BY day ASC',
      day,
    );
    return rows.map(toEntry);
  },

  async all(): Promise<MoodEntry[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<MoodRow>(
      'SELECT day, rating, created_at FROM mood_entry ORDER BY day ASC',
    );
    return rows.map(toEntry);
  },
};
