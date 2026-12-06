import type { SQLiteDatabase } from 'expo-sqlite';

/**
 * Ordered schema migrations. Each entry moves the database one version up;
 * the current version is kept in SQLite's `PRAGMA user_version`.
 */
const MIGRATIONS: readonly string[] = [
  `
  CREATE TABLE person (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL DEFAULT '',
    maiden_name TEXT,
    sex TEXT NOT NULL CHECK (sex IN ('female', 'male', 'other')),
    birth_date TEXT,
    birth_place TEXT,
    death_date TEXT,
    death_place TEXT,
    is_living INTEGER NOT NULL DEFAULT 1,
    photo_uri TEXT,
    notes TEXT
  );
  CREATE TABLE relationship (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL CHECK (type IN ('parent', 'partner')),
    person_a_id INTEGER NOT NULL REFERENCES person(id) ON DELETE CASCADE,
    person_b_id INTEGER NOT NULL REFERENCES person(id) ON DELETE CASCADE,
    UNIQUE (type, person_a_id, person_b_id)
  );
  CREATE INDEX relationship_a ON relationship(person_a_id);
  CREATE INDEX relationship_b ON relationship(person_b_id);
  CREATE TABLE event (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    person_id INTEGER NOT NULL REFERENCES person(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    date TEXT NOT NULL DEFAULT '',
    place TEXT NOT NULL DEFAULT '',
    description TEXT
  );
  CREATE INDEX event_person ON event(person_id);
  CREATE TABLE media (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    person_id INTEGER NOT NULL REFERENCES person(id) ON DELETE CASCADE,
    uri TEXT NOT NULL,
    kind TEXT NOT NULL CHECK (kind IN ('photo', 'document')),
    caption TEXT,
    year INTEGER
  );
  CREATE INDEX media_person ON media(person_id);
  CREATE TABLE setting (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );
  `,
  `ALTER TABLE person ADD COLUMN short_note TEXT;`,
  `ALTER TABLE relationship ADD COLUMN ended INTEGER NOT NULL DEFAULT 0;`,
];

export async function migrate(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;

  for (let version = current; version < MIGRATIONS.length; version++) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(MIGRATIONS[version]);
      await db.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
  }
}
