import { describe, expect, it } from '@jest/globals';

import { writeFtt } from '../export/fttWriter';
import { parseFtt } from '../import/fttParser';
import { shortNoteFacts } from '../import/shortNoteFacts';
import type { FamilyGraph, Person } from '../models';
import { fullName, isUnnamed, shortName } from '../names';
import { searchPeople } from '../search';

const person = (overrides: Partial<Person> & Pick<Person, 'id'>): Person => ({
  firstName: '',
  lastName: '',
  sex: 'other',
  isLiving: true,
  ...overrides,
});

describe('shortNoteFacts', () => {
  it('reads a wedding date', () => {
    expect(shortNoteFacts('1 żona Ślub 21.09.1936, cm. Baćkowice').marriageDate).toBe('1936-09-21');
    expect(shortNoteFacts('2 mąż Rzuchów Ślub 1980').marriageDate).toBe('1980');
  });

  it('reads a birth place written after "ur."', () => {
    expect(shortNoteFacts('ur. Żerniki ').birthPlace).toBe('Żerniki');
    expect(shortNoteFacts('cm. Baćkowice ur. Nieskurzów Nowy').birthPlace).toBe('Nieskurzów Nowy');
    expect(shortNoteFacts('ur. Modliborzyce, zm. Kielce').birthPlace).toBe('Modliborzyce');
  });

  it('ignores notes without those facts', () => {
    expect(shortNoteFacts('Babcia Dominika')).toEqual({});
    expect(shortNoteFacts('17.08.1977')).toEqual({});
  });
});

describe('short notes in .ftz files', () => {
  const line = (cols: Record<number, string>) => Array.from({ length: 29 }, (_, i) => cols[i] ?? '0').join('\t');

  it('turns a wedding in the note into a marriage event and keeps the note', () => {
    const tree = parseFtt(
      ['1\t0\t1', line({ 0: '1', 12: 'Tyrała', 13: 'Anna', 24: '2', 25: 'Ślub 16.02.1927 ur. Żerniki' })].join('\n'),
    );
    expect(tree.people[0]).toMatchObject({ shortNote: 'Ślub 16.02.1927 ur. Żerniki', birthPlace: 'Żerniki' });
    expect(tree.events).toEqual([{ sourceId: 1, type: 'marriage', date: '1927-02-16', place: '' }]);
  });

  it('writes the note back without repeating what it already says', () => {
    const graph: FamilyGraph = {
      people: new Map([[1, person({ id: 1, firstName: 'Anna', shortNote: 'ur. Żerniki', birthPlace: 'Żerniki', maidenName: 'Grzyb' })]]),
      relationships: [],
    };
    const columns = writeFtt(graph, 1).split('\n')[1].split('\t');
    expect(columns[25]).toBe('ur. Żerniki, z d. Grzyb');
  });
});

describe('unnamed people', () => {
  it('get a placeholder name that follows their sex', () => {
    expect(fullName(person({ id: 1, sex: 'female' }))).toBe('Nieznana');
    expect(shortName(person({ id: 1, sex: 'male' }))).toBe('Nieznany');
    expect(fullName(person({ id: 1 }))).toBe('Osoba nieznana');
    expect(isUnnamed(person({ id: 1, lastName: 'Kowalski' }))).toBe(false);
    expect(shortName(person({ id: 1, lastName: 'Kowalski' }))).toBe('Kowalski');
  });

  it('come last in search results, and the note is searchable', () => {
    const people = [
      person({ id: 1 }),
      person({ id: 2, firstName: 'Jan', lastName: 'Nowak' }),
      person({ id: 3, firstName: 'Ewa', lastName: 'Adamska', shortNote: 'Fryzjer' }),
    ];
    expect(searchPeople(people, '').map((p) => p.id)).toEqual([3, 2, 1]);
    expect(searchPeople(people, 'fryzjer').map((p) => p.id)).toEqual([3]);
  });
});
