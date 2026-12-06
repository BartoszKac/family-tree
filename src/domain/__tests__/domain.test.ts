import { describe, expect, it } from '@jest/globals';
import { formatDate, parseUserDate } from '../dates';
import { Kinship } from '../kinship';
import type { FamilyGraph, Person, Relationship } from '../models';
import { familyName } from '../names';
import { draftToPerson, EMPTY_DRAFT, validateDraft } from '../personDraft';
import { planRelationships } from '../relativePlan';
import { buildFanSlots, slotAt } from '../fanLayout';
import { formatStats } from '../stats';

const person = (id: number, firstName: string, sex: Person['sex'], birthDate?: string): Person => ({
  id, firstName, lastName: 'Kowalski', sex, birthDate, isLiving: true,
});

const parent = (a: number, b: number, id: number): Relationship => ({ id, type: 'parent', personAId: a, personBId: b });

function sampleGraph(): FamilyGraph {
  const people = [
    person(1, 'Jan', 'male', '1938'), person(2, 'Maria', 'female', '1941'),
    person(3, 'Piotr', 'male', '1965'), person(4, 'Anna', 'female', '1968'),
    person(5, 'Aleksandra', 'female', '1994'), person(6, 'Michał', 'male', '1997-03-14'),
  ];
  return {
    people: new Map(people.map((p) => [p.id, p])),
    relationships: [
      parent(1, 3, 1), parent(2, 3, 2),
      parent(3, 5, 3), parent(4, 5, 4), parent(3, 6, 5), parent(4, 6, 6),
      { id: 7, type: 'partner', personAId: 3, personBId: 4 },
    ],
  };
}

describe('dates', () => {
  it.each([
    ['1997', '1997'], ['14.03.1997', '1997-03-14'], ['1997-03-14', '1997-03-14'],
    ['03.1997', '1997-03'], ['', undefined], ['31.02.1997', null], ['abc', null],
  ])('parses %p', (input, expected) => expect(parseUserDate(input)).toBe(expected));

  it('formats Polish style', () => {
    expect(formatDate('1997-03-14')).toBe('14.03.1997');
    expect(formatDate('1997')).toBe('1997');
  });
});

describe('familyName', () => {
  it.each([
    ['Kowalski', 'Kowalscy'], ['Kowalska', 'Kowalscy'], ['Nowicki', 'Nowiccy'],
    ['Nowak', 'Nowakowie'], ['Tyrała', 'Tyrałowie'],
  ])('%s -> %s', (input, expected) => expect(familyName(input)).toBe(expected));
});

describe('Kinship', () => {
  const kinship = new Kinship(sampleGraph());

  it('derives siblings, grandparents and children', () => {
    expect(kinship.siblings(6).map((p) => p.firstName)).toEqual(['Aleksandra']);
    expect(kinship.grandparents(6).map((p) => p.firstName)).toEqual(['Jan', 'Maria']);
    expect(kinship.children(3)).toHaveLength(2);
    expect(kinship.partners(4).map((p) => p.firstName)).toEqual(['Piotr']);
  });

  it('counts generations and formats stats', () => {
    expect(kinship.generationCount()).toBe(3);
    expect(formatStats({ peopleCount: 48, generationCount: 5, earliestYear: 1868 })).toBe('48 osób · 5 pokoleń · od 1868 r.');
    expect(formatStats({ peopleCount: 2, generationCount: 1 })).toBe('2 osoby · 1 pokolenie');
  });
});

describe('person draft', () => {
  it('requires only the first name', () => {
    expect(validateDraft(EMPTY_DRAFT)).toEqual({ firstName: 'Podaj imię albo nazwisko.' });
    expect(validateDraft({ ...EMPTY_DRAFT, firstName: 'Jan' })).toEqual({});
  });

  it('rejects bad dates and converts good ones', () => {
    const draft = { ...EMPTY_DRAFT, firstName: 'Jan', birthDate: '14.03.1997', isLiving: false, deathDate: 'x' };
    expect(validateDraft(draft).deathDate).toBeDefined();
    const person = draftToPerson({ ...draft, deathDate: '2011' });
    expect(person).toMatchObject({ birthDate: '1997-03-14', deathDate: '2011', isLiving: false });
  });
});

describe('planRelationships', () => {
  const kinship = new Kinship(sampleGraph());

  it('links a new child to both partners', () => {
    expect(planRelationships(kinship, 3, 'child', 99)).toEqual([
      { type: 'parent', personAId: 3, personBId: 99 },
      { type: 'parent', personAId: 4, personBId: 99 },
    ]);
  });

  it('links a sibling to the same parents and refuses a third parent', () => {
    expect(planRelationships(kinship, 6, 'sibling', 99)).toHaveLength(2);
    expect(() => planRelationships(kinship, 6, 'parent', 99)).toThrow('dwoje rodziców');
  });
});

describe('fan chart', () => {
  const kinship = new Kinship(sampleGraph());
  const slots = buildFanSlots(kinship, 6);
  const radius = 100;

  it('puts the father on the left and the mother on the right', () => {
    const parents = slots.filter((slot) => slot.generation === 1);
    expect(parents.map((slot) => slot.person?.firstName)).toEqual(['Piotr', 'Anna']);
    expect(slots.filter((slot) => slot.generation === 2).map((slot) => slot.person?.firstName)).toEqual(['Jan', 'Maria', undefined, undefined]);
  });

  it('finds the slot under a point', () => {
    expect(slotAt(slots, 0, -5, radius)?.person?.firstName).toBe('Michał');
    expect(slotAt(slots, -30, -5, radius)?.person?.firstName).toBe('Piotr');
    expect(slotAt(slots, 30, -5, radius)?.person?.firstName).toBe('Anna');
    expect(slotAt(slots, -50, -5, radius)?.person?.firstName).toBe('Jan');
    expect(slotAt(slots, 0, 10, radius)).toBeUndefined();
  });
});
