import type { FuzzyDate, Sex } from '../models';

import type { ImportedEvent, ImportedPerson, ImportedRelationship, ImportedTree } from './importedTree';
import { shortNoteFacts } from './shortNoteFacts';

/**
 * Parser for "node.ftt", the tab-separated file inside a ".ftz" backup made by
 * the mobile app "Quick Family Tree" (Digital Gene).
 *
 * Layout (reverse-engineered):
 *  - line 1: `<personCount> <familyCount> <selectedPersonId>`
 *  - person lines (29 columns):
 *      0 id, 2 id of the family the person is a child of, 3 child order,
 *      12 last name, 13 first name,
 *      16 birth flag, 17-19 birth year/month/day,
 *      20 death flag, 21-23 death year/month/day,
 *      24 sex (1 male, 2 female), 25 short note (shown next to the name),
 *      28 long note (HTML <br>)
 *  - family lines (12 columns): 0 family id, 1 ended-couple flag, 2 husband id, 4 wife id
 * Zero means "none" for ids and "unknown" for date parts.
 */

const PERSON_COLUMNS = 29;
const FAMILY_COLUMNS = 12;

const DATE_KNOWN = '128';
const DEATH_LIVING = '2';
const DEATH_UNKNOWN = '0';
/** People born before this year with no death data are assumed deceased. */
const ASSUMED_DECEASED_BEFORE = 1920;

interface Family {
  husbandId: number;
  wifeId: number;
  /** Column 1: the couple is no longer together. */
  ended: boolean;
}

export class FttFormatError extends Error {}

export function parseFtt(content: string): ImportedTree {
  const lines = content.replace(/^﻿/, '').split(/\r?\n/).filter((line) => line.trim() !== '');
  if (lines.length === 0) throw new FttFormatError('Plik jest pusty.');

  const header = lines[0].split('\t');
  const people: ImportedPerson[] = [];
  const events: ImportedEvent[] = [];
  const childFamily = new Map<number, number>();
  const families = new Map<number, Family>();

  for (const line of lines.slice(1)) {
    const columns = line.split('\t');
    if (columns.length >= PERSON_COLUMNS) {
      const person = parsePerson(columns);
      people.push(person);
      const marriageDate = person.shortNote && shortNoteFacts(person.shortNote).marriageDate;
      if (marriageDate) events.push({ sourceId: person.sourceId, type: 'marriage', date: marriageDate, place: '' });
      const familyId = toInt(columns[2]);
      if (familyId) childFamily.set(person.sourceId, familyId);
    } else if (columns.length >= FAMILY_COLUMNS) {
      families.set(toInt(columns[0]), {
        husbandId: toInt(columns[2]),
        wifeId: toInt(columns[4]),
        ended: columns[1] === '1',
      });
    }
  }

  if (people.length === 0) throw new FttFormatError('W pliku nie ma żadnych osób.');

  const knownIds = new Set(people.map((person) => person.sourceId));
  const relationships = [
    ...partnerLinks(families, knownIds),
    ...parentLinks(childFamily, families, knownIds),
  ];

  const selectedId = toInt(header[2]);
  return {
    people,
    relationships,
    events,
    centralSourceId: knownIds.has(selectedId) ? selectedId : people[0].sourceId,
  };
}

function parsePerson(columns: string[]): ImportedPerson {
  const birthDate = toDate(columns[16], columns[17], columns[18], columns[19]);
  const deathDate = toDate(columns[20], columns[21], columns[22], columns[23]);
  const shortNote = cleanNote(columns[25]);
  const notes = cleanNote(columns[28]);

  return {
    sourceId: toInt(columns[0]),
    firstName: columns[13]?.trim() ?? '',
    lastName: columns[12]?.trim() ?? '',
    sex: toSex(columns[24]),
    shortNote,
    birthPlace: shortNote ? shortNoteFacts(shortNote).birthPlace : undefined,
    birthDate,
    deathDate,
    isLiving: isLiving(columns[20], deathDate, birthDate),
    notes,
  };
}

function partnerLinks(families: Map<number, Family>, knownIds: Set<number>): ImportedRelationship[] {
  return [...families.values()]
    .filter((family) => knownIds.has(family.husbandId) && knownIds.has(family.wifeId))
    .map((family) => ({
      type: 'partner',
      sourceAId: family.husbandId,
      sourceBId: family.wifeId,
      ended: family.ended,
    }));
}

function parentLinks(
  childFamily: Map<number, number>,
  families: Map<number, Family>,
  knownIds: Set<number>,
): ImportedRelationship[] {
  const links: ImportedRelationship[] = [];
  for (const [childId, familyId] of childFamily) {
    const family = families.get(familyId);
    if (!family) continue;
    for (const parentId of [family.husbandId, family.wifeId]) {
      if (knownIds.has(parentId)) links.push({ type: 'parent', sourceAId: parentId, sourceBId: childId });
    }
  }
  return links;
}

function toInt(value: string | undefined): number {
  const number = Number.parseInt(value ?? '', 10);
  return Number.isFinite(number) ? number : 0;
}

function toDate(flag: string, year: string, month: string, day: string): FuzzyDate | undefined {
  const y = toInt(year);
  if (flag !== DATE_KNOWN || y <= 0) return undefined;
  const m = toInt(month);
  const d = toInt(day);
  const pad = (value: number) => String(value).padStart(2, '0');
  if (m < 1 || m > 12) return String(y);
  if (d < 1 || d > 31) return `${y}-${pad(m)}`;
  return `${y}-${pad(m)}-${pad(d)}`;
}

function toSex(value: string): Sex {
  if (value === '1') return 'male';
  if (value === '2') return 'female';
  return 'other';
}

function isLiving(deathFlag: string, deathDate: FuzzyDate | undefined, birthDate: FuzzyDate | undefined): boolean {
  if (deathDate) return false;
  if (deathFlag === DEATH_LIVING) return true;
  if (deathFlag !== DEATH_UNKNOWN) return false; // e.g. "3": deceased, date unknown
  const birthYear = birthDate ? Number(birthDate.slice(0, 4)) : undefined;
  return birthYear === undefined || birthYear >= ASSUMED_DECEASED_BEFORE;
}

function cleanNote(text: string | undefined): string | undefined {
  const note = (text ?? '').replace(/<br\s*\/?>/gi, '\n').replace(/\n{3,}/g, '\n\n').trim();
  return note || undefined;
}

/** Path of a person's portrait inside the .ftz archive, e.g. "face/84820.jpg". */
export function facePathFor(sourceId: number): string {
  return `face/${sourceId}.jpg`;
}
