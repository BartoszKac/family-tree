import type { Kinship } from './kinship';
import type { Person, PersonId, Sex } from './models';

/**
 * "How are we related?" Finds the closest common ancestor of two people and
 * names the relation in Polish, from the point of view of `fromId`
 * (e.g. Michał -> Jan: "dziadek"). Falls back to in-law relations.
 */

export interface RelationshipDescription {
  /** Name of the relation, e.g. "stryj", "kuzynka", "teściowa". */
  label: string;
  /** The closest common ancestor, when the relation is by blood. */
  commonAncestor?: Person;
}

interface AncestorStep {
  depth: number;
  /** The person on this side directly below the ancestor (null for depth 0). */
  childOnPath: PersonId | null;
}

const MAX_DEPTH = 12;

export function describeRelationship(
  kinship: Kinship,
  fromId: PersonId,
  toId: PersonId,
): RelationshipDescription | null {
  if (fromId === toId) return { label: 'ty' };
  const target = kinship.person(toId);
  if (!target) return null;
  return bloodRelation(kinship, fromId, target) ?? inLawRelation(kinship, fromId, target);
}

function bloodRelation(kinship: Kinship, fromId: PersonId, target: Person): RelationshipDescription | null {
  const fromAncestors = ancestors(kinship, fromId);
  const toAncestors = ancestors(kinship, target.id);

  let best: { ancestorId: PersonId; up: AncestorStep; down: AncestorStep } | null = null;
  for (const [ancestorId, up] of fromAncestors) {
    const down = toAncestors.get(ancestorId);
    if (!down) continue;
    if (!best || up.depth + down.depth < best.up.depth + best.down.depth) best = { ancestorId, up, down };
  }
  if (!best) return null;

  const label = bloodLabel(kinship, fromId, target, best.up, best.down);
  const commonAncestor = best.up.depth > 0 && best.down.depth > 0 ? kinship.person(best.ancestorId) : undefined;
  return { label, commonAncestor };
}

function bloodLabel(kinship: Kinship, fromId: PersonId, target: Person, up: AncestorStep, down: AncestorStep): string {
  const sex = target.sex;
  const { depth: u } = up;
  const { depth: d } = down;

  if (d === 0) return ancestorLabel(u, sex);
  if (u === 0) return descendantLabel(d, sex);

  if (u === 1 && d === 1) {
    const shared = sharedParentCount(kinship, fromId, target.id);
    const sibling = pick(sex, 'brat', 'siostra', 'rodzeństwo');
    return shared === 1 ? `${sibling} ${pick(sex, 'przyrodni', 'przyrodnia', 'przyrodnie')}` : sibling;
  }

  if (d === 1) {
    // Sibling of an ancestor. The ancestor on my side is `up.childOnPath`.
    const viaAncestor = kinship.person(up.childOnPath!);
    if (u === 2) return uncleOrAunt(sex, viaAncestor?.sex);
    return `${pick(sex, 'brat', 'siostra', 'rodzeństwo')} ${genitive(ancestorLabel(u - 1, viaAncestor?.sex ?? 'other'))}`;
  }

  if (u === 1) {
    // Descendant of my sibling. The sibling is `down.childOnPath`.
    const sibling = kinship.person(down.childOnPath!);
    if (d === 2) return nephewOrNiece(sex, sibling?.sex);
    const siblingWord = sibling?.sex === 'female' ? 'siostry' : sibling?.sex === 'male' ? 'brata' : 'rodzeństwa';
    return `${descendantLabel(d - 1, sex)} ${siblingWord}`;
  }

  if (u === d) {
    const degree = u - 1;
    const base = pick(sex, 'kuzyn', 'kuzynka', 'kuzyn');
    return degree === 1 ? base : `${base} ${ROMAN[degree] ?? degree} stopnia`;
  }
  return pick(sex, 'daleki krewny', 'daleka krewna', 'daleki krewny');
}

function inLawRelation(kinship: Kinship, fromId: PersonId, target: Person): RelationshipDescription | null {
  const sex = target.sex;
  const ids = (people: Person[]) => new Set(people.map((person) => person.id));
  const myPartners = ids(kinship.partners(fromId).filter((partner) => !kinship.partnershipEnded(fromId, partner.id)));
  const exPartners = ids(kinship.partners(fromId).filter((partner) => kinship.partnershipEnded(fromId, partner.id)));
  const myParents = ids(kinship.parents(fromId));
  const myChildren = ids(kinship.children(fromId));
  const mySiblings = ids(kinship.siblings(fromId));
  const theirPartners = kinship.partners(target.id).map((person) => person.id);

  if (myPartners.has(target.id)) return { label: pick(sex, 'mąż', 'żona', 'partner') };
  if (exPartners.has(target.id)) return { label: pick(sex, 'były mąż', 'była żona', 'były partner') };
  if (theirPartners.some((id) => myChildren.has(id))) return { label: pick(sex, 'zięć', 'synowa', 'partner dziecka') };
  if (theirPartners.some((id) => myParents.has(id))) return { label: pick(sex, 'ojczym', 'macocha', 'partner rodzica') };
  if (theirPartners.some((id) => mySiblings.has(id))) return { label: pick(sex, 'szwagier', 'bratowa', 'szwagier') };
  for (const partnerId of myPartners) {
    if (kinship.parents(partnerId).some((person) => person.id === target.id)) {
      return { label: pick(sex, 'teść', 'teściowa', 'teść') };
    }
    if (kinship.siblings(partnerId).some((person) => person.id === target.id)) {
      return { label: pick(sex, 'szwagier', 'szwagierka', 'szwagier') };
    }
    if (kinship.children(partnerId).some((person) => person.id === target.id)) {
      return { label: pick(sex, 'pasierb', 'pasierbica', 'pasierb') };
    }
  }
  return null;
}

/** Every ancestor (and the person, at depth 0) with the shortest distance. */
function ancestors(kinship: Kinship, id: PersonId): Map<PersonId, AncestorStep> {
  const result = new Map<PersonId, AncestorStep>([[id, { depth: 0, childOnPath: null }]]);
  let frontier: PersonId[] = [id];
  for (let depth = 1; depth <= MAX_DEPTH && frontier.length > 0; depth++) {
    const next: typeof frontier = [];
    for (const currentId of frontier) {
      for (const parent of kinship.parents(currentId)) {
        if (result.has(parent.id)) continue;
        result.set(parent.id, { depth, childOnPath: currentId });
        next.push(parent.id);
      }
    }
    frontier = next;
  }
  return result;
}

function sharedParentCount(kinship: Kinship, a: PersonId, b: PersonId): number {
  const parentsOfB = new Set(kinship.parents(b).map((person) => person.id));
  return kinship.parents(a).filter((person) => parentsOfB.has(person.id)).length;
}

function ancestorLabel(depth: number, sex: Sex): string {
  if (depth === 1) return pick(sex, 'ojciec', 'matka', 'rodzic');
  return 'pra'.repeat(depth - 2) + pick(sex, 'dziadek', 'babcia', 'dziadek');
}

function descendantLabel(depth: number, sex: Sex): string {
  if (depth === 1) return pick(sex, 'syn', 'córka', 'dziecko');
  return 'pra'.repeat(depth - 2) + pick(sex, 'wnuk', 'wnuczka', 'wnuk');
}

/** Father's brother is "stryj", mother's brother "wuj"; both sisters are "ciotka". */
function uncleOrAunt(sex: Sex, parentSex: Sex | undefined): string {
  if (sex === 'female') return 'ciotka';
  if (parentSex === 'male') return 'stryj';
  if (parentSex === 'female') return 'wuj';
  return 'wujek';
}

function nephewOrNiece(sex: Sex, siblingSex: Sex | undefined): string {
  if (siblingSex === 'female') return pick(sex, 'siostrzeniec', 'siostrzenica', 'siostrzeniec');
  return pick(sex, 'bratanek', 'bratanica', 'bratanek');
}

/** Genitive of ancestor words: "dziadek" -> "dziadka", "prababcia" -> "prababci". */
function genitive(word: string): string {
  if (word.endsWith('dziadek')) return word.replace(/dziadek$/, 'dziadka');
  if (word.endsWith('babcia')) return word.replace(/babcia$/, 'babci');
  if (word === 'ojciec') return 'ojca';
  if (word === 'matka') return 'matki';
  return word;
}

function pick(sex: Sex, male: string, female: string, other: string): string {
  return sex === 'male' ? male : sex === 'female' ? female : other;
}

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
