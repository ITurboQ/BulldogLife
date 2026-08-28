/**
 * The care log — the spine of the app.
 *
 * Every bar on the Diary, every total on Profile and every quest tick is derived from these rows.
 * Nothing is aggregated on write: the log is the truth, and the summaries are functions of it
 * (`src/domain/stats.ts`).
 */

import { toDay } from '@/domain/dates';
import type { CareKind, LogEntry } from '@/domain/types';

import { getDatabase } from '../db';

interface LogRow {
  id: number;
  kind: string;
  created_at: string;
  day: string;
}

function toEntry(row: LogRow): LogEntry {
  return { id: row.id, kind: row.kind as CareKind, createdAt: row.created_at, day: row.day };
}

export const logRepository = {
  async add(kind: CareKind, when: Date = new Date()): Promise<LogEntry> {
    const db = await getDatabase();
    const createdAt = when.toISOString();
    const day = toDay(when);

    const result = await db.runAsync(
      'INSERT INTO log_entry (kind, created_at, day) VALUES (?, ?, ?)',
      kind,
      createdAt,
      day,
    );

    return { id: result.lastInsertRowId, kind, createdAt, day };
  },

  /** Everything, oldest first. Small by construction — a heavy user writes a few rows a day. */
  async all(): Promise<LogEntry[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<LogRow>(
      'SELECT id, kind, created_at, day FROM log_entry ORDER BY created_at ASC',
    );
    return rows.map(toEntry);
  },

  /** Entries on or after a day key — the Diary window. */
  async since(day: string): Promise<LogEntry[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<LogRow>(
      'SELECT id, kind, created_at, day FROM log_entry WHERE day >= ? ORDER BY created_at ASC',
      day,
    );
    return rows.map(toEntry);
  },

  async forDay(day: string): Promise<LogEntry[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<LogRow>(
      'SELECT id, kind, created_at, day FROM log_entry WHERE day = ? ORDER BY created_at ASC',
      day,
    );
    return rows.map(toEntry);
  },

  /**
   * The most recent entry of each kind, for the cooldown clocks.
   *
   * One query rather than four, and it reads the same rows the charts do, so a cooldown can never
   * describe an action the log does not contain.
   */
  async latestPerKind(): Promise<LogEntry[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<LogRow>(
      `SELECT id, kind, created_at, day FROM log_entry
       WHERE id IN (SELECT MAX(id) FROM log_entry GROUP BY kind)`,
    );
    return rows.map(toEntry);
  },
};
