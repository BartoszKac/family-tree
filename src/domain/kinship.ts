import type { FamilyGraph, Person, PersonId, Relationship, Sex } from './models';

/**
 * Read-only queries over the family graph. All derived relatives (siblings,
 * children, grandparents) are computed here from parent/partner links.
 */
export class Kinship {
  private readonly parentsOf = new Map<PersonId, PersonId[]>();
  private readonly childrenOf = new Map<PersonId, PersonId[]>();
  private readonly partnersOf = new Map<PersonId, PersonId[]>();
  private readonly endedPairs = new Set<string>();
  private readonly partnershipIds = new Map<string, number>();

  constructor(private readonly graph: FamilyGraph) {
    for (const relation of graph.relationships) this.index(relation);
  }

  person(id: PersonId): Person | undefined {
    return this.graph.people.get(id);
  }

  parents(id: PersonId): Person[] {
    return this.resolve(this.parentsOf.get(id));
  }

  children(id: PersonId): Person[] {
    return this.resolve(this.childrenOf.get(id));
  }

  partners(id: PersonId): Person[] {
    return this.resolve(this.partnersOf.get(id));
  }

  /** Id of the partner relationship between two people, to change it later. */
  partnershipId(a: PersonId, b: PersonId): number | undefined {
    return this.partnershipIds.get(pairKey(a, b));
  }

  /** True when the two were a couple but are not together any more. */
  partnershipEnded(a: PersonId, b: PersonId): boolean {
    return this.endedPairs.has(pairKey(a, b));
  }

  /** People sharing at least one parent, without the person themself. */
  siblings(id: PersonId): Person[] {
    const siblingIds = new Set<PersonId>();
    for (const parentId of this.parentsOf.get(id) ?? []) {
      for (const childId of this.childrenOf.get(parentId) ?? []) {
        if (childId !== id) siblingIds.add(childId);
      }
    }
    return this.resolve([...siblingIds]);
  }

  grandparents(id: PersonId): Person[] {
    return this.parents(id).flatMap((parent) => this.parents(parent.id));
  }

  /** Father first, then mother, then anyone else, so layouts are stable. */
  orderedParents(id: PersonId): Person[] {
    return [...this.parents(id)].sort(
      (a, b) => SEX_ORDER[a.sex] - SEX_ORDER[b.sex],
    );
  }

  /** Number of generations in the longest parent-to-child line. */
  generationCount(): number {
    const depth = new Map<PersonId, number>();
    const visiting = new Set<PersonId>();

    const depthOf = (id: PersonId): number => {
      const known = depth.get(id);
      if (known !== undefined) return known;
      if (visiting.has(id)) return 0; // guards against cyclic bad data
      visiting.add(id);
      const parentDepths = (this.parentsOf.get(id) ?? []).map(depthOf);
      visiting.delete(id);
      const result = 1 + Math.max(0, ...parentDepths);
      depth.set(id, result);
      return result;
    };

    let max = 0;
    for (const id of this.graph.people.keys()) max = Math.max(max, depthOf(id));
    return max;
  }

  private index(relation: Relationship): void {
    const { personAId: a, personBId: b } = relation;
    if (relation.type === 'parent') {
      push(this.parentsOf, b, a);
      push(this.childrenOf, a, b);
    } else {
      push(this.partnersOf, a, b);
      push(this.partnersOf, b, a);
      this.partnershipIds.set(pairKey(a, b), relation.id);
      if (relation.ended) this.endedPairs.add(pairKey(a, b));
    }
  }

  private resolve(ids: readonly PersonId[] | undefined): Person[] {
    return (ids ?? [])
      .map((id) => this.graph.people.get(id))
      .filter((person): person is Person => person !== undefined);
  }
}

const SEX_ORDER: Record<Sex, number> = { male: 0, female: 1, other: 2 };

function push(map: Map<PersonId, PersonId[]>, key: PersonId, value: PersonId): void {
  const list = map.get(key);
  if (!list) map.set(key, [value]);
  else if (!list.includes(value)) list.push(value);
}

const pairKey = (a: PersonId, b: PersonId): string => (a < b ? `${a}-${b}` : `${b}-${a}`);
