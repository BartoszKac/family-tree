import { describe, expect, it } from '@jest/globals';

import { writeFtt } from '../export/fttWriter';
import { fromGedcomDate, toGedcomDate } from '../gedcom/gedcomDates';
import { parseGedcom } from '../gedcom/gedcomParser';
import { writeGedcom } from '../gedcom/gedcomWriter';
import { parseFtt } from '../import/fttParser';
import type { ImportedTree } from '../import/importedTree';
import { Kinship } from '../kinship';
import type { FamilyGraph, Person, Relationship } from '../models';
import { describeRelationship } from '../relationshipFinder';
import { buildChronicle, upcomingAnniversaries } from '../chronicle';

let nextRelationId = 1;
const person = (id: number, firstName: string, sex: Person['sex'], extra: Partial<Person> = {}): Person => ({
  id, firstName, lastName: 'Kowalski', sex, isLiving: true, ...extra,
});
const parent = (a: number, b: number): Relationship => ({ id: nextRelationId++, type: 'parent', personAId: a, personBId: b });
const partner = (a: number, b: number): Relationship => ({ id: nextRelationId++, type: 'partner', personAId: a, personBId: b });

/**
 * 1 Jan + 2 Maria -> 3 Piotr, 7 Tomasz
 * 3 Piotr + 4 Anna -> 5 Aleksandra, 6 Michał
 * 7 Tomasz -> 8 Kasia;  6 Michał + 9 Ewa;  10 Adam is Ewa's father;  5 Aleksandra -> 11 Ola
 */
function family(): FamilyGraph {
  const people = [
    person(1, 'Jan', 'male', { birthDate: '1938', isLiving: false, deathDate: '2011', birthPlace: 'Tarnów' }),
    person(2, 'Maria', 'female', { maidenName: 'Nowak', birthDate: '1941-05-02' }),
    person(3, 'Piotr', 'male', { birthDate: '1965' }),
    person(4, 'Anna', 'female', { lastName: 'Kowalska' }),
    person(5, 'Aleksandra', 'female', { birthDate: '1994' }),
    person(6, 'Michał', 'male', { birthDate: '1997-03-14', notes: 'linia 1\nlinia 2' }),
    person(7, 'Tomasz', 'male'),
    person(8, 'Kasia', 'female'),
    person(9, 'Ewa', 'female'),
    person(10, 'Adam', 'male'),
    person(11, 'Ola', 'female'),
  ];
  return {
    people: new Map(people.map((p) => [p.id, p])),
    relationships: [
      partner(1, 2), parent(1, 3), parent(2, 3), parent(1, 7), parent(2, 7),
      partner(3, 4), parent(3, 5), parent(4, 5), parent(3, 6), parent(4, 6),
      parent(7, 8), partner(6, 9), parent(10, 9), parent(5, 11),
    ],
  };
}

function summary(tree: ImportedTree) {
  const name = new Map(tree.people.map((p) => [p.sourceId, p.firstName]));
  return tree.relationships
    .map((r) => `${r.type}:${name.get(r.sourceAId)}>${name.get(r.sourceBId)}`)
    .sort();
}

const EXPECTED_LINKS = [
  'parent:Jan>Piotr', 'parent:Maria>Piotr', 'parent:Jan>Tomasz', 'parent:Maria>Tomasz',
  'parent:Piotr>Aleksandra', 'parent:Anna>Aleksandra', 'parent:Piotr>Michał', 'parent:Anna>Michał',
  'parent:Tomasz>Kasia', 'parent:Adam>Ewa', 'parent:Aleksandra>Ola',
];

describe('.ftz round trip', () => {
  const tree = parseFtt(writeFtt(family(), 6));

  it('keeps people, dates and the central person', () => {
    expect(tree.people).toHaveLength(11);
    expect(tree.centralSourceId).toBe(6);
    expect(tree.people.find((p) => p.sourceId === 1)).toMatchObject({ birthDate: '1938', deathDate: '2011', isLiving: false });
    expect(tree.people.find((p) => p.sourceId === 6)?.notes).toContain('linia 1\nlinia 2');
  });

  it('keeps all parent links', () => {
    const links = summary(tree).filter((link) => link.startsWith('parent'));
    expect(links).toEqual([...EXPECTED_LINKS].sort());
  });
});

describe('GEDCOM', () => {
  it.each([
    ['1997-03-14', '14 MAR 1997'], ['1997-03', 'MAR 1997'], ['1997', '1997'],
  ])('formats %s', (input, expected) => expect(toGedcomDate(input)).toBe(expected));

  it.each([
    ['ABT 1900', '1900'], ['BET 1850 AND 1860', '1850'], ['2 JAN 1901', '1901-01-02'], ['unknown', undefined],
  ])('reads %s', (input, expected) => expect(fromGedcomDate(input)).toBe(expected));

  it('round-trips people, maiden names and links', () => {
    const text = writeGedcom({ graph: family(), centralId: 6 });
    expect(text).toContain('1 CHAR UTF-8');
    const tree = parseGedcom(text);
    expect(tree.people).toHaveLength(11);
    expect(tree.people.find((p) => p.firstName === 'Maria')).toMatchObject({ lastName: 'Kowalski', maidenName: 'Nowak', birthDate: '1941-05-02' });
    expect(tree.people.find((p) => p.firstName === 'Michał')?.notes).toBe('linia 1\nlinia 2');
    expect(summary(tree).filter((link) => link.startsWith('parent'))).toEqual([...EXPECTED_LINKS].sort());
    expect(tree.people.find((p) => p.sourceId === tree.centralSourceId)?.firstName).toBe('Michał');
  });

  it('rejects files without a header', () => {
    expect(() => parseGedcom('hello')).toThrow('GEDCOM');
  });
});

describe('describeRelationship (from Michał)', () => {
  const kinship = new Kinship(family());
  const label = (toId: number) => describeRelationship(kinship, 6, toId)?.label;

  it.each([
    [3, 'ojciec'], [1, 'dziadek'], [2, 'babcia'], [5, 'siostra'], [7, 'stryj'],
    [8, 'kuzynka'], [11, 'siostrzenica'], [9, 'żona'], [10, 'teść'],
  ])('person %i is %s', (id, expected) => expect(label(id)).toBe(expected));

  it('names the common ancestor for cousins', () => {
    expect(describeRelationship(kinship, 6, 8)?.commonAncestor?.firstName).toBe('Jan');
  });

  it('works in the other direction too', () => {
    expect(describeRelationship(kinship, 1, 6)?.label).toBe('wnuk');
    expect(describeRelationship(kinship, 7, 6)?.label).toBe('bratanek');
  });
});

describe('chronicle and anniversaries', () => {
  const people = [...family().people.values()];

  it('lists births and deaths newest first', () => {
    const entries = buildChronicle(people, []);
    expect(entries[0]).toMatchObject({ personId: 1, title: 'Zgon', date: '2011' });
    expect(entries[1]).toMatchObject({ personId: 6, title: 'Narodziny' });
    expect(entries.some((entry) => entry.personId === 1 && entry.title === 'Zgon')).toBe(true);
  });

  it('finds birthdays with full dates only', () => {
    const list = upcomingAnniversaries(people, new Date(2026, 2, 10), 10);
    expect(list).toEqual([expect.objectContaining({ personId: 6, kind: 'birthday', daysAway: 4, years: 29 })]);
  });
});
