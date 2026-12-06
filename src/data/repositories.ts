import type {
  LifeEvent,
  Media,
  NewLifeEvent,
  NewMedia,
  NewPerson,
  NewRelationship,
  Person,
  PersonId,
  Relationship,
} from '@/domain/models';

/**
 * Storage contracts. Screens and services depend only on these interfaces,
 * so the local SQLite implementation can later be swapped for a backend.
 */

export interface PersonRepository {
  getAll(): Promise<Person[]>;
  getById(id: PersonId): Promise<Person | null>;
  create(person: NewPerson): Promise<Person>;
  update(person: Person): Promise<void>;
}

export interface RelationshipRepository {
  getAll(): Promise<Relationship[]>;
  create(relationship: NewRelationship): Promise<Relationship>;
  /** Marks a partner relationship as ended (divorce, separation) or restores it. */
  setEnded(id: number, ended: boolean): Promise<void>;
}

export interface EventRepository {
  getAll(): Promise<LifeEvent[]>;
  getForPerson(personId: PersonId): Promise<LifeEvent[]>;
  create(event: NewLifeEvent): Promise<LifeEvent>;
}

export interface MediaRepository {
  getAll(): Promise<Media[]>;
  getForPerson(personId: PersonId): Promise<Media[]>;
  create(media: NewMedia): Promise<Media>;
}

export interface SettingsRepository {
  getCentralPersonId(): Promise<PersonId | null>;
  setCentralPersonId(id: PersonId): Promise<void>;
  /** True once the sample family has been created (it is created only once). */
  isSampleSeeded(): Promise<boolean>;
  markSampleSeeded(): Promise<void>;
}

export interface Repositories {
  people: PersonRepository;
  relationships: RelationshipRepository;
  events: EventRepository;
  media: MediaRepository;
  settings: SettingsRepository;
  /** Runs work atomically: all writes succeed or none do. */
  transaction(work: () => Promise<void>): Promise<void>;
  /** Removes every family record (before an import or a fresh start). */
  clearAll(): Promise<void>;
}
