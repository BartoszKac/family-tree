import type { Kinship } from '@/domain/kinship';
import type { Person, PersonId } from '@/domain/models';
import { relationLabel, type RelationRole } from '@/domain/relationLabels';

export interface RelativeEntry {
  person: Person;
  label: string;
  /** Set for partners: the relationship that can be marked as ended. */
  partnership?: { id: number; ended: boolean };
}

const FORMER_PARTNER: Record<Person['sex'], string> = { male: 'były mąż', female: 'była żona', other: 'były partner' };

const ORDER: readonly [RelationRole, (kinship: Kinship, id: PersonId) => Person[]][] = [
  ['parent', (k, id) => k.orderedParents(id)],
  ['partner', (k, id) => k.partners(id)],
  ['sibling', (k, id) => k.siblings(id)],
  ['child', (k, id) => k.children(id)],
];

/** Parents, partners, siblings and children of a person, in that order. */
export function closestRelatives(kinship: Kinship, id: PersonId): RelativeEntry[] {
  return ORDER.flatMap(([role, find]) =>
    find(kinship, id).map((person): RelativeEntry => {
      if (role !== 'partner') return { person, label: relationLabel(role, person.sex) };
      const ended = kinship.partnershipEnded(id, person.id);
      const partnershipId = kinship.partnershipId(id, person.id);
      return {
        person,
        label: ended ? FORMER_PARTNER[person.sex] : relationLabel(role, person.sex),
        partnership: partnershipId === undefined ? undefined : { id: partnershipId, ended },
      };
    }),
  );
}
