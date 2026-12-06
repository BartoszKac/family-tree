import type { Kinship } from './kinship';
import type { NewRelationship, PersonId, RelativeKind } from './models';

export class RelativePlanError extends Error {}

/**
 * Decides which relationships to store when a new person is added as a
 * relative of `anchorId`. Only direct links are created; everything else is
 * derived later by Kinship.
 */
export function planRelationships(
  kinship: Kinship,
  anchorId: PersonId,
  kind: RelativeKind,
  newId: PersonId,
): NewRelationship[] {
  const parent = (a: PersonId, b: PersonId): NewRelationship => ({ type: 'parent', personAId: a, personBId: b });
  const partner = (a: PersonId, b: PersonId): NewRelationship => ({ type: 'partner', personAId: a, personBId: b });

  switch (kind) {
    case 'parent': {
      const existing = kinship.parents(anchorId);
      if (existing.length >= 2) throw new RelativePlanError('Ta osoba ma już dwoje rodziców.');
      const links = [parent(newId, anchorId)];
      if (existing.length === 1) links.push(partner(existing[0].id, newId));
      return links;
    }
    case 'child': {
      const links = [parent(anchorId, newId)];
      const partners = kinship.partners(anchorId);
      if (partners.length === 1) links.push(parent(partners[0].id, newId));
      return links;
    }
    case 'sibling': {
      const parents = kinship.parents(anchorId);
      if (parents.length === 0) {
        throw new RelativePlanError('Aby dopisać rodzeństwo, najpierw dodaj rodzica tej osoby.');
      }
      return parents.map((p) => parent(p.id, newId));
    }
    case 'partner':
      return [partner(anchorId, newId)];
  }
}

/** Checks the rule before anything is saved, so the form can show it. */
export function validateRelativeKind(kinship: Kinship, anchorId: PersonId, kind: RelativeKind): string | null {
  try {
    planRelationships(kinship, anchorId, kind, -1);
    return null;
  } catch (error) {
    if (error instanceof RelativePlanError) return error.message;
    throw error;
  }
}
