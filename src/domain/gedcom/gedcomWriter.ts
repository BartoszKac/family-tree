import { buildFamilies } from '../export/families';
import type { EventType, FamilyGraph, LifeEvent, Person, PersonId } from '../models';

import { toGedcomDate } from './gedcomDates';

/**
 * Writes a GEDCOM 5.5.1 file (UTF-8): the standard exchange format accepted by
 * MyHeritage, Ancestry, FamilySearch, Gramps and most genealogy programs.
 */

const EVENT_TAGS: Partial<Record<EventType, string>> = {
  baptism: 'BAPM',
  school: 'EDUC',
  move: 'RESI',
  other: 'EVEN',
};

export interface GedcomInput {
  graph: FamilyGraph;
  events?: readonly LifeEvent[];
  centralId?: PersonId | null;
}

export function writeGedcom({ graph, events = [], centralId }: GedcomInput): string {
  const families = buildFamilies(graph);
  const lines: string[] = [
    '0 HEAD',
    '1 SOUR KORZENIE',
    '2 NAME Korzenie',
    '1 GEDC',
    '2 VERS 5.5.1',
    '2 FORM LINEAGE-LINKED',
    '1 CHAR UTF-8',
    '1 LANG Polish',
  ];
  if (centralId) lines.push(`1 _HOME ${personRef(centralId)}`);

  const famc = new Map<PersonId, number[]>();
  const fams = new Map<PersonId, number[]>();
  for (const family of families) {
    for (const parentId of [family.husbandId, family.wifeId]) {
      if (parentId !== undefined) push(fams, parentId, family.index);
    }
    for (const childId of family.childIds) push(famc, childId, family.index);
  }

  const eventsByPerson = new Map<PersonId, LifeEvent[]>();
  for (const event of events) push(eventsByPerson, event.personId, event);

  for (const person of graph.people.values()) {
    lines.push(...personRecord(person, eventsByPerson.get(person.id) ?? []));
    for (const index of famc.get(person.id) ?? []) lines.push(`1 FAMC ${familyRef(index)}`);
    for (const index of fams.get(person.id) ?? []) lines.push(`1 FAMS ${familyRef(index)}`);
  }

  for (const family of families) {
    lines.push(`0 ${familyRef(family.index)} FAM`);
    if (family.husbandId !== undefined) lines.push(`1 HUSB ${personRef(family.husbandId)}`);
    if (family.wifeId !== undefined) lines.push(`1 WIFE ${personRef(family.wifeId)}`);
    if (family.ended) lines.push('1 DIV Y');
    for (const childId of family.childIds) lines.push(`1 CHIL ${personRef(childId)}`);
  }

  lines.push('0 TRLR');
  return lines.join('\n') + '\n';
}

function personRecord(person: Person, events: LifeEvent[]): string[] {
  const surname = person.maidenName ?? person.lastName;
  const lines = [`0 ${personRef(person.id)} INDI`, `1 NAME ${oneLine(person.firstName)} /${oneLine(surname)}/`];
  if (person.firstName) lines.push(`2 GIVN ${oneLine(person.firstName)}`);
  if (surname) lines.push(`2 SURN ${oneLine(surname)}`);
  if (person.maidenName && person.lastName) lines.push(`2 _MARNM ${oneLine(person.lastName)}`);
  if (person.sex !== 'other') lines.push(`1 SEX ${person.sex === 'male' ? 'M' : 'F'}`);

  lines.push(...eventBlock('BIRT', person.birthDate, person.birthPlace));
  if (!person.isLiving) {
    const death = eventBlock('DEAT', person.deathDate, person.deathPlace);
    lines.push(...(death.length > 0 ? death : ['1 DEAT Y']));
  }
  for (const event of events) {
    const tag = EVENT_TAGS[event.type];
    if (!tag) continue; // birth/death come from the person; marriage needs a family record
    lines.push(...eventBlock(tag, event.date || undefined, event.place, event.description, true));
  }
  const notes = [person.shortNote, person.notes].filter(Boolean).join('\n\n');
  if (notes) lines.push(...noteLines(notes));
  return lines;
}

function eventBlock(tag: string, date?: string, place?: string, description?: string, always = false): string[] {
  if (!date && !place && !description && !always) return [];
  const lines = [description && tag === 'EVEN' ? `1 EVEN ${oneLine(description)}` : `1 ${tag}`];
  if (description && tag !== 'EVEN') lines.push(`2 TYPE ${oneLine(description)}`);
  if (date) lines.push(`2 DATE ${toGedcomDate(date)}`);
  if (place) lines.push(`2 PLAC ${oneLine(place)}`);
  return lines;
}

/** Multi-line notes use CONT for each further line. */
function noteLines(note: string): string[] {
  const [first, ...rest] = note.split(/\r?\n/);
  return [`1 NOTE ${first}`, ...rest.map((line) => `2 CONT ${line}`)];
}

const personRef = (id: PersonId) => `@I${id}@`;
const familyRef = (index: number) => `@F${index}@`;
const oneLine = (text: string) => text.replace(/[\r\n]+/g, ' ').trim();

function push<K, V>(map: Map<K, V[]>, key: K, value: V): void {
  const list = map.get(key);
  if (list) list.push(value);
  else map.set(key, [value]);
}
