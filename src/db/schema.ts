import type { SQLiteDatabase } from 'expo-sqlite';

export const DATABASE_NAME = 'showtime.db';

/**
 * Schema versions are applied in order using SQLite's own `user_version`
 * pragma, so upgrading an existing install only runs the steps it is missing.
 * Append new migrations here; never edit one that has shipped.
 */
const MIGRATIONS: ((db: SQLiteDatabase) => Promise<void>)[] = [
  async (db) => {
    await db.execAsync(`
      CREATE TABLE items (
        id           INTEGER PRIMARY KEY AUTOINCREMENT,
        tmdb_id      INTEGER NOT NULL,
        media_type   TEXT    NOT NULL CHECK (media_type IN ('movie', 'tv')),
        title        TEXT    NOT NULL,
        poster_path  TEXT,
        backdrop_path TEXT,
        release_date TEXT,
        overview     TEXT,
        vote_average REAL,
        genres       TEXT    NOT NULL DEFAULT '[]',
        runtime      INTEGER,
        status       TEXT    NOT NULL CHECK (status IN ('watchlist', 'watched')),
        added_at     TEXT    NOT NULL,
        watched_at   TEXT,
        UNIQUE (media_type, tmdb_id)
      );

      CREATE INDEX idx_items_status ON items (status, added_at DESC);
    `);
  },
];

export async function migrate(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL;');

  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;

  while (version < MIGRATIONS.length) {
    await MIGRATIONS[version](db);
    version += 1;
  }

  // PRAGMA statements cannot be parameterised, and `version` is a number we
  // derived ourselves, so interpolation here is safe.
  await db.execAsync(`PRAGMA user_version = ${version}`);
}
