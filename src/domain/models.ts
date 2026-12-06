/**
 * Core domain model. Only direct facts are stored (people, parent and partner
 * links, events, media). Siblings, children and grandparents are derived from
 * relationships, see kinship.ts.
 */

export type PersonId = number;

export type Sex = 'female' | 'male' | 'other';

/**
 * A date that may be only partially known. Stored as ISO-like text:
 * "1997" (year only), "1997-03" (month) or "1997-03-14" (full date).
 */
export type FuzzyDate = string;

export interface Person {
  id: PersonId;
  firstName: string;
  lastName: string;
  maidenName?: string;
  /** Short free-text tag shown next to the name, e.g. "Babcia Dominika" or "Fryzjer". */
  shortNote?: string;
  sex: Sex;
  birthDate?: FuzzyDate;
  birthPlace?: string;
  deathDate?: FuzzyDate;
  deathPlace?: string;
  isLiving: boolean;
  photoUri?: string;
  notes?: string;
}

export type NewPerson = Omit<Person, 'id'>;

export type RelationshipType = 'parent' | 'partner';

/** For "parent": personA is the parent of personB. */
export interface Relationship {
  id: number;
  type: RelationshipType;
  personAId: PersonId;
  personBId: PersonId;
  /** For "partner": the couple is no longer together (divorce, separation). */
  ended?: boolean;
}

export type NewRelationship = Omit<Relationship, 'id'>;

export type EventType =
  | 'birth'
  | 'baptism'
  | 'marriage'
  | 'school'
  | 'move'
  | 'death'
  | 'other';

export interface LifeEvent {
  id: number;
  personId: PersonId;
  type: EventType;
  date: FuzzyDate;
  place: string;
  description?: string;
}

export type NewLifeEvent = Omit<LifeEvent, 'id'>;

export type MediaKind = 'photo' | 'document';

export interface Media {
  id: number;
  personId: PersonId;
  uri: string;
  kind: MediaKind;
  caption?: string;
  year?: number;
}

export type NewMedia = Omit<Media, 'id'>;

/** The kind of relative chosen in the "add relative" form. */
export type RelativeKind = 'parent' | 'sibling' | 'partner' | 'child';

/** A snapshot of the whole family graph, enough to draw and query the tree. */
export interface FamilyGraph {
  people: ReadonlyMap<PersonId, Person>;
  relationships: readonly Relationship[];
}
