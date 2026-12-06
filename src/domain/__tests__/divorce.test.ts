import { describe, expect, it } from '@jest/globals';

import { writeFtt } from '../export/fttWriter';
import { parseGedcom } from '../gedcom/gedcomParser';
import { writeGedcom } from '../gedcom/gedcomWriter';
import { parseFtt } from '../import/fttParser';
import { Kinship } from '../kinship';
import type { FamilyGraph, Person, Relationship } from '../models';
import { describeRelationship } from '../relationshipFinder';

const person = (id: number, firstName: string, sex: Person['sex']): Person => ({
  id,
  firstName,
  lastName: 'Test',
  sex,
  isLiving: true,
});

/** Jan was married to Ewa (ended) and now to Anna. Jan and Ewa have a son, Piotr. */
function graph(): FamilyGraph {
  const people = [person(1, 'Jan', 'male'), person(2, 'Ewa', 'female'), person(3, 'Anna', 'female'), person(4, 'Piotr', 'male')];
  const relationships: Relationship[] = [
    { id: 1, type: 'partner', personAId: 1, personBId: 2, ended: true },
    { id: 2, type: 'partner', personAId: 1, personBId: 3 },
    { id: 3, type: 'parent', personAId: 1, personBId: 4 },
    { id: 4, type: 'parent', personAId: 2, personBId: 4 },
  ];
  return { people: new Map(people.map((p) => [p.id, p])), relationships };
}

describe('ended partnerships survive export and import', () => {
  it('in .ftz files', () => {
    const tree = parseFtt(writeFtt(graph(), 1));
    const partners = tree.relationships.filter((link) => link.type === 'partner');
    const ended = partners.filter((link) => link.ended);
    expect(partners).toHaveLength(2);
    expect(ended).toHaveLength(1);
    expect([ended[0].sourceAId, ended[0].sourceBId].sort()).toEqual([1, 2]);
  });

  it('in GEDCOM files (DIV record)', () => {
    const text = writeGedcom({ graph: graph(), events: [], centralId: 1 });
    expect(text).toContain('1 DIV Y');
    const partners = parseGedcom(text).relationships.filter((link) => link.type === 'partner');
    expect(partners.filter((link) => link.ended)).toHaveLength(1);
    expect(partners).toHaveLength(2);
  });
});

describe('labels for former partners', () => {
  const kinship = new Kinship(graph());

  it('calls an ex "była żona" and the current wife "żona"', () => {
    expect(describeRelationship(kinship, 1, 2)?.label).toBe('była żona');
    expect(describeRelationship(kinship, 1, 3)?.label).toBe('żona');
  });

  it('does not make in-laws out of an ex', () => {
    expect(kinship.partnershipEnded(1, 2)).toBe(true);
    expect(describeRelationship(kinship, 4, 3)?.label).not.toBe('teściowa');
  });
});
