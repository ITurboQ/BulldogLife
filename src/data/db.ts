/**
 * The local database. The only file in the project that knows SQLite exists, besides the
 * repositories next door.
 *
 * One connection, opened lazily and shared. `getDatabase()` is safe to call from anywhere and any
 * number of times — the promise is cached, so two screens mounting at once cannot open two
 * connections or run the migration twice.
 *
 * There is no server, no sync and no export. Everything the app knows lives in this one file on
 * the device, and `resetAll()` is the user's own delete button for it (Profile → Settings).
 */

import * as SQLite from 'expo-sqlite';

const DATABASE_NAME = 'bulldoglife.db';

let connection: Promise<SQLite.SQLiteDatabase> | null = null;

/**
 * Schema, as an ordered list of migrations.
 *
 * `PRAGMA user_version` records how many have run. Adding a release means appending a string here;
 * never editing one that has shipped, because a device that already ran it will not run it again.
 */
const MIGRATIONS: string[] = [
  `
  CREATE TABLE IF NOT EXISTS pet (
    id          INTEGER PRIMARY KEY CHECK (id = 1),
    name        TEXT    NOT NULL,
    variant     TEXT    NOT NULL,
    created_at  TEXT    NOT NULL,
    coins       INTEGER NOT NULL DEFAULT 0,
    xp          INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS log_entry (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    kind        TEXT NOT NULL,
    created_at  TEXT NOT NULL,
    day         TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS log_entry_day ON log_entry (day);

  CREATE TABLE IF NOT EXISTS mood_entry (
    day         TEXT PRIMARY KEY,
    rating      INTEGER NOT NULL,
    created_at  TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS item_state (
    item_id     TEXT PRIMARY KEY,
    owned       INTEGER NOT NULL DEFAULT 0,
    favorite    INTEGER NOT NULL DEFAULT 0,
    equipped    INTEGER NOT NULL DEFAULT 0,
    acquired_at TEXT
  );

  CREATE TABLE IF NOT EXISTS quest_state (
    day         TEXT NOT NULL,
    quest_id    TEXT NOT NULL,
    claimed_at  TEXT NOT NULL,
    PRIMARY KEY (day, quest_id)
  );

  CREATE TABLE IF NOT EXISTS settings (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  `,
];

async function migrate(db: SQLite.SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const applied = row?.user_version ?? 0;

  for (let version = applied; version < MIGRATIONS.length; version += 1) {
    const statement = MIGRATIONS[version];
    if (statement) await db.execAsync(statement);
  }

  if (applied < MIGRATIONS.length) {
    // PRAGMA will not take a bound parameter, and the value is a array length, not user input.
    await db.execAsync(`PRAGMA user_version = ${MIGRATIONS.length}`);
  }
}

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!connection) {
    connection = (async () => {
      const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
      await db.execAsync('PRAGMA foreign_keys = ON');
      await migrate(db);
      return db;
    })().catch((error: unknown) => {
      // Do not cache a failed open, or the app is broken until it is force-quit.
      connection = null;
      throw error;
    });
  }

  return connection;
}

/**
 * Wipes every table.
 *
 * Rows rather than the file: dropping the database out from under an open connection is how you
 * get a "database is closed" crash on the next screen, and the tables are recreated identically
 * anyway. Settings go too — after a reset the app is exactly as it was on first install, including
 * the first-run flow.
 */
export async function resetAll(): Promise<void> {
  const db = await getDatabase();
  await db.execAsync(`
    DELETE FROM pet;
    DELETE FROM log_entry;
    DELETE FROM mood_entry;
    DELETE FROM item_state;
    DELETE FROM quest_state;
    DELETE FROM settings;
  `);
}

/** Test seam: forgets the cached connection so a suite can open a fresh one. */
export function __resetConnectionForTests(): void {
  connection = null;
}
