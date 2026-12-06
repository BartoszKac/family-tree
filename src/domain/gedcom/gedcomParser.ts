import type { FuzzyDate, Sex } from '../models';
import type { ImportedPerson, ImportedRelationship, ImportedTree } from '../import/importedTree';

import { fromGedcomDate } from './gedcomDates';

/** Reads a GEDCOM (5.5 / 5.5.1 / 7) file into an ImportedTree. */

interface GedcomNode {
  tag: string;
  value: string;
  xref?: string;
  children: GedcomNode[];
}

export class GedcomFormatError extends Error {}

const LINE = /^\s*(\d+)\s+(?:(@[^@]+@)\s+)?(\S+)(?:\s(.*))?$/;
const ASSUMED_DECEASED_BEFORE = 1920;

export function parseGedcom(content: string): ImportedTree {
  const records = parseRecords(content.replace(/^﻿/, ''));
  if (!records.some((record) => record.tag === 'HEAD')) {
    throw new GedcomFormatError('To nie jest plik GEDCOM (brak nagłówka HEAD).');
  }

  const ids = new Map<string, number>();
  const idOf = (xref: string) => {
    let id = ids.get(xref);
    if (id === undefined) {
      id = ids.size + 1;
      ids.set(xref, id);
    }
    return id;
  };

  const people: ImportedPerson[] = records
    .filter((record) => record.tag === 'INDI' && record.xref)
    .map((record) => readPerson(record, idOf(record.xref!)));
  if (people.length === 0) throw new GedcomFormatError('W pliku nie ma żadnych osób.');

  const known = new Set(people.map((person) => person.sourceId));
  const relationships: ImportedRelationship[] = [];
  for (const family of records.filter((record) => record.tag === 'FAM')) {
    const parents = ['HUSB', 'WIFE']
      .map((tag) => child(family, tag)?.value)
      .filter((xref): xref is string => Boolean(xref))
      .map(idOf)
      .filter((id) => known.has(id));
    if (parents.length === 2) {
      relationships.push({
        type: 'partner',
        sourceAId: parents[0],
        sourceBId: parents[1],
        ended: child(family, 'DIV') !== undefined,
      });
    }
    for (const childNode of family.children.filter((node) => node.tag === 'CHIL')) {
      const childId = idOf(childNode.value);
      if (!known.has(childId)) continue;
      for (const parentId of parents) relationships.push({ type: 'parent', sourceAId: parentId, sourceBId: childId });
    }
  }

  const home = records.find((record) => record.tag === 'HEAD')?.children.find((node) => node.tag === '_HOME')?.value;
  const homeId = home ? ids.get(home) : undefined;
  return { people, relationships, centralSourceId: homeId ?? people[0].sourceId };
}

function readPerson(record: GedcomNode, sourceId: number): ImportedPerson {
  const name = child(record, 'NAME');
  const { firstName, surname } = splitName(name);
  const married = name ? child(name, '_MARNM')?.value.trim() : undefined;

  const birth = child(record, 'BIRT');
  const death = child(record, 'DEAT');
  const birthDate = dateOf(birth);
  const deathDate = dateOf(death);
  const birthYear = birthDate ? Number(birthDate.slice(0, 4)) : undefined;

  return {
    sourceId,
    firstName,
    lastName: married || surname,
    maidenName: married ? surname || undefined : undefined,
    sex: sexOf(child(record, 'SEX')?.value),
    birthDate,
    birthPlace: child(birth, 'PLAC')?.value.trim() || undefined,
    deathDate,
    deathPlace: child(death, 'PLAC')?.value.trim() || undefined,
    isLiving: !death && (birthYear === undefined || birthYear >= ASSUMED_DECEASED_BEFORE),
    notes: notesOf(record),
  };
}

function splitName(name: GedcomNode | undefined): { firstName: string; surname: string } {
  if (!name) return { firstName: '', surname: '' };
  const given = child(name, 'GIVN')?.value;
  const surn = child(name, 'SURN')?.value;
  const match = /^(.*?)\s*\/([^/]*)\/\s*(.*)$/.exec(name.value);
  const firstName = (given ?? (match ? `${match[1]} ${match[3]}` : name.value)).trim();
  const surname = (surn ?? match?.[2] ?? '').trim();
  return { firstName, surname };
}

function dateOf(event: GedcomNode | undefined): FuzzyDate | undefined {
  const value = child(event, 'DATE')?.value;
  return value ? fromGedcomDate(value) : undefined;
}

function sexOf(value: string | undefined): Sex {
  if (value?.startsWith('M')) return 'male';
  if (value?.startsWith('F')) return 'female';
  return 'other';
}

function notesOf(record: GedcomNode): string | undefined {
  const notes = record.children
    .filter((node) => node.tag === 'NOTE' && !node.value.startsWith('@'))
    .map((node) => joinContinuations(node));
  return notes.length > 0 ? notes.join('\n\n') : undefined;
}

function joinContinuations(node: GedcomNode): string {
  return node.children.reduce(
    (text, part) => (part.tag === 'CONT' ? `${text}\n${part.value}` : part.tag === 'CONC' ? text + part.value : text),
    node.value,
  );
}

function child(node: GedcomNode | undefined, tag: string): GedcomNode | undefined {
  return node?.children.find((candidate) => candidate.tag === tag);
}

/** Builds the record tree from "level [xref] tag [value]" lines. */
function parseRecords(content: string): GedcomNode[] {
  const roots: GedcomNode[] = [];
  const stack: GedcomNode[] = [];
  for (const raw of content.split(/\r?\n|\r/)) {
    const match = LINE.exec(raw);
    if (!match) continue;
    const level = Number(match[1]);
    const node: GedcomNode = { tag: match[3].toUpperCase(), value: match[4] ?? '', xref: match[2], children: [] };
    stack.length = level;
    if (level === 0) roots.push(node);
    else stack[level - 1]?.children.push(node);
    stack[level] = node;
  }
  return roots;
}
