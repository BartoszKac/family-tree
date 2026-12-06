import type { FamilyGraph, FuzzyDate, Person, PersonId } from '../models';

import { buildFamilies } from './families';

/**
 * Writes "node.ftt" in the format read by fttParser, so a tree can go back
 * to the "Quick Family Tree" app or be re-imported here.
 */

const DATE_KNOWN = '128';
const DATE_UNKNOWN = '2';
const DEATH_NO_DATE = '3';
/** Family ids must not collide with person ids inside the file. */
const FAMILY_ID_OFFSET = 1_000_000;

export function writeFtt(graph: FamilyGraph, centralId: PersonId | null): string {
  const families = buildFamilies(graph);
  const familyIdOf = (index: number) => FAMILY_ID_OFFSET + index;

  const childFamily = new Map<PersonId, { familyId: number; order: number }>();
  for (const family of families) {
    family.childIds.forEach((childId, order) => childFamily.set(childId, { familyId: familyIdOf(family.index), order }));
  }

  const people = [...graph.people.values()];
  const header = [people.length, families.length, centralId ?? people[0]?.id ?? 0].join('\t');
  const personLines = people.map((person) => personLine(person, childFamily.get(person.id)));
  const familyLines = families.map((family) =>
    [familyIdOf(family.index), family.ended ? 1 : 0, family.husbandId ?? 0, 0, family.wifeId ?? 0, 0, '0.00', '0.00', 0, 0, 0, 0].join('\t'),
  );

  return '﻿' + [header, ...personLines, ...familyLines].join('\n') + '\n';
}

function personLine(person: Person, family?: { familyId: number; order: number }): string {
  const birth = dateColumns(person.birthDate);
  const death = person.isLiving
    ? [DATE_UNKNOWN, 0, 0, 0]
    : person.deathDate
      ? dateColumns(person.deathDate)
      : [DEATH_NO_DATE, 0, 0, 0];

  return [
    person.id,
    0,
    family?.familyId ?? 0,
    family?.order ?? 0,
    0,
    0,
    '0.00',
    '0.00',
    0,
    0,
    0,
    0,
    clean(person.lastName),
    clean(person.firstName),
    '',
    '',
    ...birth,
    ...death,
    person.sex === 'male' ? 1 : person.sex === 'female' ? 2 : 0,
    clean(shortNote(person)),
    '',
    '',
    (person.notes ?? '').replace(/\t/g, ' ').replace(/\r?\n/g, '<br>'),
  ].join('\t');
}

function dateColumns(date: FuzzyDate | undefined): (string | number)[] {
  if (!date) return [DATE_UNKNOWN, 0, 0, 0];
  const [year, month, day] = date.split('-').map(Number);
  return [DATE_KNOWN, year, month || 0, day || 0];
}

/**
 * The short note column holds the person's own note plus what the source app
 * has no fields for: maiden name and places (skipped when the note already says it).
 */
function shortNote(person: Person): string {
  const own = person.shortNote ?? '';
  const extras = (
    [
      ['z d.', person.maidenName],
      ['ur.', person.birthPlace],
      ['zm.', person.deathPlace],
    ] as const
  )
    .filter(([, value]) => value && !own.includes(value))
    .map(([prefix, value]) => `${prefix} ${value}`);
  return [own, ...extras].filter(Boolean).join(', ');
}

/** Tabs and line breaks would break the column layout. */
function clean(text: string): string {
  return text.replace(/[\t\r\n]+/g, ' ').trim();
}
