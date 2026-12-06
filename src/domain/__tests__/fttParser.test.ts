import { describe, expect, it } from '@jest/globals';
import { parseFtt } from '../import/fttParser';

const person = (cols: Record<number, string>): string =>
  Array.from({ length: 29 }, (_, index) => cols[index] ?? '0').join('\t');

const family = (id: number, husband: number, wife: number): string =>
  [id, 0, husband, 0, wife, 0, '0.00', '0.00', 0, 0, 0, 0].join('\t');

const SAMPLE = [
  '﻿3\t1\t30',
  person({ 0: '10', 2: '0', 12: 'Kowalski', 13: 'Jan ', 16: '128', 17: '1938', 18: '0', 19: '0', 20: '128', 21: '2011', 22: '5', 23: '0', 24: '1' }),
  person({ 0: '20', 2: '0', 12: 'Nowak', 13: 'Maria', 16: '128', 17: '1941', 20: '2', 24: '2', 25: 'Bochnia', 28: 'a<br>b' }),
  person({ 0: '30', 2: '500', 12: 'Kowalski', 13: 'Piotr', 16: '128', 17: '1965', 18: '6', 19: '21', 20: '2', 24: '1' }),
  family(500, 10, 20),
].join('\r\n');

describe('parseFtt', () => {
  const tree = parseFtt(SAMPLE);

  it('reads people with names, sex and fuzzy dates', () => {
    expect(tree.people).toHaveLength(3);
    const jan = tree.people[0];
    expect(jan).toMatchObject({ firstName: 'Jan', lastName: 'Kowalski', sex: 'male', birthDate: '1938', deathDate: '2011-05', isLiving: false });
    expect(tree.people[2].birthDate).toBe('1965-06-21');
  });

  it('keeps the short note apart and turns <br> notes into text', () => {
    expect(tree.people[1].shortNote).toBe('Bochnia');
    expect(tree.people[1].notes).toBe('a\nb');
  });

  it('builds partner and parent links from families', () => {
    expect(tree.relationships).toEqual(
      expect.arrayContaining([
        { type: 'partner', sourceAId: 10, sourceBId: 20, ended: false },
        { type: 'parent', sourceAId: 10, sourceBId: 30 },
        { type: 'parent', sourceAId: 20, sourceBId: 30 },
      ]),
    );
    expect(tree.relationships).toHaveLength(3);
  });

  it('uses the selected person from the header as the centre', () => {
    expect(tree.centralSourceId).toBe(30);
  });
});
