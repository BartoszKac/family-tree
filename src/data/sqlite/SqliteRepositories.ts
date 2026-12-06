import type { SQLiteDatabase } from 'expo-sqlite';

import type {
  EventType,
  LifeEvent,
  Media,
  MediaKind,
  NewLifeEvent,
  NewMedia,
  NewPerson,
  NewRelationship,
  Person,
  PersonId,
  Relationship,
  RelationshipType,
  Sex,
} from '@/domain/models';

import type {
  EventRepository,
  MediaRepository,
  PersonRepository,
  RelationshipRepository,
  Repositories,
  SettingsRepository,
} from '../repositories';

type Nullable<T> = T | null;

interface PersonRow {
  id: number;
  first_name: string;
  last_name: string;
  maiden_name: Nullable<string>;
  short_note: Nullable<string>;
  sex: Sex;
  birth_date: Nullable<string>;
  birth_place: Nullable<string>;
  death_date: Nullable<string>;
  death_place: Nullable<string>;
  is_living: number;
  photo_uri: Nullable<string>;
  notes: Nullable<string>;
}

interface RelationshipRow {
  id: number;
  type: RelationshipType;
  person_a_id: number;
  person_b_id: number;
  ended: number;
}

interface EventRow {
  id: number;
  person_id: number;
  type: EventType;
  date: string;
  place: string;
  description: Nullable<string>;
}

interface MediaRow {
  id: number;
  person_id: number;
  uri: string;
  kind: MediaKind;
  caption: Nullable<string>;
  year: Nullable<number>;
}

const optional = <T>(value: Nullable<T>): T | undefined => value ?? undefined;
const nullable = <T>(value: T | undefined): Nullable<T> => (value === undefined || value === '' ? null : value);

function toPerson(row: PersonRow): Person {
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    maidenName: optional(row.maiden_name),
    shortNote: optional(row.short_note),
    sex: row.sex,
    birthDate: optional(row.birth_date),
    birthPlace: optional(row.birth_place),
    deathDate: optional(row.death_date),
    deathPlace: optional(row.death_place),
    isLiving: row.is_living === 1,
    photoUri: optional(row.photo_uri),
    notes: optional(row.notes),
  };
}

function toEvent(row: EventRow): LifeEvent {
  return {
    id: row.id,
    personId: row.person_id,
    type: row.type,
    date: row.date,
    place: row.place,
    description: optional(row.description),
  };
}

function toMedia(row: MediaRow): Media {
  return {
    id: row.id,
    personId: row.person_id,
    uri: row.uri,
    kind: row.kind,
    caption: optional(row.caption),
    year: optional(row.year),
  };
}

function personParams(person: NewPerson) {
  return [
    person.firstName,
    person.lastName,
    nullable(person.maidenName),
    person.sex,
    nullable(person.birthDate),
    nullable(person.birthPlace),
    nullable(person.deathDate),
    nullable(person.deathPlace),
    person.isLiving ? 1 : 0,
    nullable(person.photoUri),
    nullable(person.notes),
    nullable(person.shortNote),
  ];
}

class SqlitePersonRepository implements PersonRepository {
  constructor(private readonly db: SQLiteDatabase) {}

  async getAll(): Promise<Person[]> {
    const rows = await this.db.getAllAsync<PersonRow>('SELECT * FROM person ORDER BY id');
    return rows.map(toPerson);
  }

  async getById(id: PersonId): Promise<Person | null> {
    const row = await this.db.getFirstAsync<PersonRow>('SELECT * FROM person WHERE id = ?', id);
    return row ? toPerson(row) : null;
  }

  async create(person: NewPerson): Promise<Person> {
    const result = await this.db.runAsync(
      `INSERT INTO person (first_name, last_name, maiden_name, sex, birth_date, birth_place,
        death_date, death_place, is_living, photo_uri, notes, short_note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      personParams(person),
    );
    return { ...person, id: result.lastInsertRowId };
  }

  async update(person: Person): Promise<void> {
    await this.db.runAsync(
      `UPDATE person SET first_name = ?, last_name = ?, maiden_name = ?, sex = ?, birth_date = ?,
        birth_place = ?, death_date = ?, death_place = ?, is_living = ?, photo_uri = ?, notes = ?,
        short_note = ?
       WHERE id = ?`,
      [...personParams(person), person.id],
    );
  }
}

class SqliteRelationshipRepository implements RelationshipRepository {
  constructor(private readonly db: SQLiteDatabase) {}

  async getAll(): Promise<Relationship[]> {
    const rows = await this.db.getAllAsync<RelationshipRow>('SELECT * FROM relationship');
    return rows.map((row) => ({
      id: row.id,
      type: row.type,
      personAId: row.person_a_id,
      personBId: row.person_b_id,
      ended: row.ended === 1,
    }));
  }

  async create(relationship: NewRelationship): Promise<Relationship> {
    const result = await this.db.runAsync(
      'INSERT OR IGNORE INTO relationship (type, person_a_id, person_b_id, ended) VALUES (?, ?, ?, ?)',
      [relationship.type, relationship.personAId, relationship.personBId, relationship.ended ? 1 : 0],
    );
    return { ...relationship, id: result.lastInsertRowId };
  }

  async setEnded(id: number, ended: boolean): Promise<void> {
    await this.db.runAsync('UPDATE relationship SET ended = ? WHERE id = ?', [ended ? 1 : 0, id]);
  }
}

class SqliteEventRepository implements EventRepository {
  constructor(private readonly db: SQLiteDatabase) {}

  async getAll(): Promise<LifeEvent[]> {
    const rows = await this.db.getAllAsync<EventRow>('SELECT * FROM event ORDER BY date, id');
    return rows.map(toEvent);
  }

  async getForPerson(personId: PersonId): Promise<LifeEvent[]> {
    const rows = await this.db.getAllAsync<EventRow>(
      'SELECT * FROM event WHERE person_id = ? ORDER BY date, id',
      personId,
    );
    return rows.map(toEvent);
  }

  async create(event: NewLifeEvent): Promise<LifeEvent> {
    const result = await this.db.runAsync(
      'INSERT INTO event (person_id, type, date, place, description) VALUES (?, ?, ?, ?, ?)',
      [event.personId, event.type, event.date, event.place, nullable(event.description)],
    );
    return { ...event, id: result.lastInsertRowId };
  }
}

class SqliteMediaRepository implements MediaRepository {
  constructor(private readonly db: SQLiteDatabase) {}

  async getAll(): Promise<Media[]> {
    const rows = await this.db.getAllAsync<MediaRow>('SELECT * FROM media ORDER BY year, id');
    return rows.map(toMedia);
  }

  async getForPerson(personId: PersonId): Promise<Media[]> {
    const rows = await this.db.getAllAsync<MediaRow>(
      'SELECT * FROM media WHERE person_id = ? ORDER BY year, id',
      personId,
    );
    return rows.map(toMedia);
  }

  async create(media: NewMedia): Promise<Media> {
    const result = await this.db.runAsync(
      'INSERT INTO media (person_id, uri, kind, caption, year) VALUES (?, ?, ?, ?, ?)',
      [media.personId, media.uri, media.kind, nullable(media.caption), nullable(media.year)],
    );
    return { ...media, id: result.lastInsertRowId };
  }
}

const CENTRAL_PERSON_KEY = 'centralPersonId';
const SAMPLE_SEEDED_KEY = 'sampleSeeded';

class SqliteSettingsRepository implements SettingsRepository {
  constructor(private readonly db: SQLiteDatabase) {}

  async getCentralPersonId(): Promise<PersonId | null> {
    const value = await this.get(CENTRAL_PERSON_KEY);
    return value === null ? null : Number(value);
  }

  setCentralPersonId(id: PersonId): Promise<void> {
    return this.set(CENTRAL_PERSON_KEY, String(id));
  }

  async isSampleSeeded(): Promise<boolean> {
    return (await this.get(SAMPLE_SEEDED_KEY)) !== null;
  }

  markSampleSeeded(): Promise<void> {
    return this.set(SAMPLE_SEEDED_KEY, '1');
  }

  private async get(key: string): Promise<string | null> {
    const row = await this.db.getFirstAsync<{ value: string }>('SELECT value FROM setting WHERE key = ?', key);
    return row?.value ?? null;
  }

  private async set(key: string, value: string): Promise<void> {
    await this.db.runAsync(
      'INSERT INTO setting (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
      [key, value],
    );
  }
}

export function createSqliteRepositories(db: SQLiteDatabase): Repositories {
  return {
    people: new SqlitePersonRepository(db),
    relationships: new SqliteRelationshipRepository(db),
    events: new SqliteEventRepository(db),
    media: new SqliteMediaRepository(db),
    settings: new SqliteSettingsRepository(db),
    transaction: (work) => db.withTransactionAsync(work),
    clearAll: () =>
      db.execAsync(
        `DELETE FROM media; DELETE FROM event; DELETE FROM relationship; DELETE FROM person;
         DELETE FROM setting WHERE key = '${CENTRAL_PERSON_KEY}';
         DELETE FROM sqlite_sequence;`,
      ),
  };
}
