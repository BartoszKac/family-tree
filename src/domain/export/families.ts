import { Kinship } from '../kinship';
import type { FamilyGraph, Person, PersonId } from '../models';

/**
 * Family units used by external formats (.ftz, GEDCOM): a couple (or a single
 * parent) and their children. Built from parent/partner relationships.
 */
export interface FamilyUnit {
  /** 1-based, stable within one export. */
  index: number;
  husbandId?: PersonId;
  wifeId?: PersonId;
  childIds: PersonId[];
  /** The couple is no longer together. */
  ended: boolean;
}

export function buildFamilies(graph: FamilyGraph): FamilyUnit[] {
  const kinship = new Kinship(graph);
  const byKey = new Map<string, { parents: Person[]; childIds: PersonId[]; ended: boolean }>();

  const unitFor = (parents: Person[]) => {
    const key = parents.map((p) => p.id).sort((a, b) => a - b).join('+');
    let unit = byKey.get(key);
    if (!unit) {
      unit = { parents, childIds: [], ended: false };
      byKey.set(key, unit);
    }
    return unit;
  };

  for (const relation of graph.relationships) {
    if (relation.type !== 'partner') continue;
    const a = graph.people.get(relation.personAId);
    const b = graph.people.get(relation.personBId);
    if (a && b) unitFor([a, b]).ended = Boolean(relation.ended);
  }

  const children = [...graph.people.values()].sort(byBirth);
  for (const child of children) {
    const parents = kinship.orderedParents(child.id).slice(0, 2);
    if (parents.length > 0) unitFor(parents).childIds.push(child.id);
  }

  return [...byKey.values()].map((unit, position) => {
    const [first, second] = unit.parents;
    const { husband, wife } = assignRoles(first, second);
    return { index: position + 1, husbandId: husband?.id, wifeId: wife?.id, childIds: unit.childIds, ended: unit.ended };
  });
}

/** Husband/wife slots by sex; same-sex or unknown couples keep their order. */
function assignRoles(first: Person, second?: Person): { husband?: Person; wife?: Person } {
  if (!second) return first.sex === 'female' ? { wife: first } : { husband: first };
  if (first.sex === 'female' && second.sex !== 'female') return { husband: second, wife: first };
  return { husband: first, wife: second };
}

function byBirth(a: Person, b: Person): number {
  return (a.birthDate ?? '9999').localeCompare(b.birthDate ?? '9999') || a.id - b.id;
}
