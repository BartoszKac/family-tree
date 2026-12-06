import { useMemo } from 'react';

import type { PersonId } from '@/domain/models';
import { describeRelationship, type RelationshipDescription } from '@/domain/relationshipFinder';

import { useFamily } from './FamilyProvider';

/** How `personId` is related to the central person ("Ty"), or null if unknown. */
export function useRelationToMe(personId: PersonId | null): RelationshipDescription | null {
  const { kinship, centralId } = useFamily();
  return useMemo(
    () =>
      personId !== null && centralId !== null && personId !== centralId
        ? describeRelationship(kinship, centralId, personId)
        : null,
    [kinship, centralId, personId],
  );
}
