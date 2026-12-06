import type { EventType, FuzzyDate, NewPerson, RelationshipType } from '../models';

/**
 * A whole tree read from an external file (.ftz, GEDCOM), before it gets
 * database ids. `sourceId` is the id used inside the file.
 */
export interface ImportedPerson extends NewPerson {
  sourceId: number;
}

export interface ImportedRelationship {
  type: RelationshipType;
  sourceAId: number;
  sourceBId: number;
  ended?: boolean;
}

export interface ImportedEvent {
  sourceId: number;
  type: EventType;
  date: FuzzyDate;
  place: string;
  description?: string;
}

export interface ImportedTree {
  people: ImportedPerson[];
  relationships: ImportedRelationship[];
  events?: ImportedEvent[];
  centralSourceId?: number;
}
