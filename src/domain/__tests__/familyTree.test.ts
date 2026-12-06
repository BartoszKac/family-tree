import { describe, expect, it } from '@jest/globals';

import { buildFamilyTree, canExpandGeneration, defaultExpansion, expandGeneration, toggleExpansion, type TreeLayout } from '../familyTree';
import { Kinship } from '../kinship';
import type { FamilyGraph, Person, Relationship } from '../models';

const person = (id: number, firstName: string, sex: Person['sex'], birthDate?: string): Person => ({
  id,
  firstName,
  lastName: 'Test',
  sex,
  birthDate,
  isLiving: false,
});
const parent = (a: number, b: number, id: number): Relationship => ({ id, type: 'parent', personAId: a, personBId: b });

/** Jan+Maria -> Piotr; Piotr+Anna -> Aleksandra, Michał; Michał -> Ola (+ Ola's other parent Kasia). */
function sampleGraph(): FamilyGraph {
  const people = [
    person(1, 'Jan', 'male', '1938'),
    person(2, 'Maria', 'female', '1941'),
    person(3, 'Piotr', 'male', '1965'),
    person(4, 'Anna', 'female', '1968'),
    person(5, 'Aleksandra', 'female', '1994'),
    person(6, 'Michał', 'male', '1997'),
    person(7, 'Kasia', 'female', '1998'),
    person(8, 'Ola', 'female', '2022'),
    person(9, 'Stefan', 'male', '1910'),
  ];
  return {
    people: new Map(people.map((p) => [p.id, p])),
    relationships: [
      parent(1, 3, 1), parent(2, 3, 2),
      parent(3, 5, 3), parent(4, 5, 4), parent(3, 6, 5), parent(4, 6, 6),
      parent(6, 8, 7), parent(7, 8, 8),
      parent(9, 1, 9),
    ],
  };
}

const kinship = new Kinship(sampleGraph());
const layoutFor = (focus: number, expansion = defaultExpansion(kinship, focus)) =>
  buildFamilyTree(kinship, focus, expansion)!;
const names = (layout: TreeLayout) => layout.nodes.map((node) => node.person.firstName).sort();
const at = (layout: TreeLayout, name: string) => layout.nodes.find((node) => node.person.firstName === name)!;

describe('buildFamilyTree', () => {
  it('starts with parents, grandparents, siblings and children of the focus person', () => {
    expect(names(layoutFor(5))).toEqual(['Aleksandra', 'Anna', 'Jan', 'Maria', 'Michał', 'Piotr']);
    expect(names(layoutFor(6))).toEqual(expect.arrayContaining(['Ola', 'Kasia']));
  });

  it('puts every generation in its own row, parents above children', () => {
    const layout = layoutFor(6);
    expect(at(layout, 'Jan').y).toBeLessThan(at(layout, 'Piotr').y);
    expect(at(layout, 'Piotr').y).toBeLessThan(at(layout, 'Michał').y);
    expect(at(layout, 'Piotr').y).toBe(at(layout, 'Anna').y);
    expect(at(layout, 'Aleksandra').y).toBe(at(layout, 'Michał').y);
  });

  it('keeps couples next to each other, father on the left', () => {
    const layout = layoutFor(6);
    const piotr = at(layout, 'Piotr');
    const anna = at(layout, 'Anna');
    expect(anna.x).toBeGreaterThan(piotr.x);
    expect(anna.x - (piotr.x + piotr.width)).toBeLessThanOrEqual(30);
  });

  it('centres children under their parents', () => {
    const layout = layoutFor(5);
    const centre = (name: string) => at(layout, name).x + at(layout, name).width / 2;
    const parentsMiddle = (centre('Piotr') + centre('Anna')) / 2;
    const childrenMiddle = (centre('Aleksandra') + centre('Michał')) / 2;
    expect(Math.abs(parentsMiddle - childrenMiddle)).toBeLessThan(1);
  });

  it('shows children and their other parent when a person is expanded downwards', () => {
    const opened = toggleExpansion(defaultExpansion(kinship, 6), 6, 'down');
    // 6 is already expanded by default (focus), so this collapses; expanding again brings Ola and Kasia.
    expect(names(layoutFor(6, opened))).not.toContain('Ola');
    const reopened = toggleExpansion(opened, 6, 'down');
    expect(names(layoutFor(6, reopened))).toEqual(expect.arrayContaining(['Ola', 'Kasia']));
    expect(at(layoutFor(6, reopened), 'Ola').y).toBeGreaterThan(at(layoutFor(6, reopened), 'Michał').y);
  });

  it('shows more ancestors when a person is expanded upwards, and hides them again', () => {
    const base = defaultExpansion(kinship, 6);
    const up = toggleExpansion(base, 1, 'up');
    expect(names(layoutFor(6, up))).toContain('Stefan');
    expect(at(layoutFor(6, up), 'Stefan').y).toBeLessThan(at(layoutFor(6, up), 'Jan').y);
    expect(names(layoutFor(6, toggleExpansion(up, 1, 'up')))).not.toContain('Stefan');
  });

  it('reports hidden relatives so the screen can offer a plus', () => {
    const layout = layoutFor(6);
    expect(at(layout, 'Jan')).toMatchObject({ parentCount: 1, upOpen: false });
    expect(at(layout, 'Michał')).toMatchObject({ childCount: 1, downOpen: true });
  });

  it('never overlaps cards, even fully expanded', () => {
    let expansion = defaultExpansion(kinship, 6);
    for (const id of [1, 2, 3, 4, 5, 6, 7, 8, 9]) {
      expansion = toggleExpansion(toggleExpansion(expansion, id, 'up'), id, 'down');
    }
    for (const layout of [layoutFor(6), layoutFor(6, expansion), layoutFor(1, expansion)]) {
      const nodes = layout.nodes;
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          const overlap = a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
          expect(overlap).toBe(false);
        }
      }
      for (const node of nodes) {
        expect(node.x).toBeGreaterThanOrEqual(0);
        expect(node.x + node.width).toBeLessThanOrEqual(layout.width);
        expect(node.y + node.height).toBeLessThanOrEqual(layout.height);
      }
      expect(layout.lines.every((line) => line.width === 1 || line.height === 1)).toBe(true);
    }
  });

  it('returns null for an unknown person', () => {
    expect(buildFamilyTree(kinship, 999, { up: new Set(), down: new Set() })).toBeNull();
  });
});

describe('former partners', () => {
  /** Piotr has two partners: Anna (current, two children) and Ewa (ex, one child). */
  function withEx(): { kinship: Kinship; focus: number } {
    const base = sampleGraph();
    const extra = [person(10, 'Ewa', 'female', '1966'), person(11, 'Zuzia', 'female', '1990')];
    const graph: FamilyGraph = {
      people: new Map([...base.people, ...extra.map((p) => [p.id, p] as const)]),
      relationships: [
        ...base.relationships,
        { id: 20, type: 'partner', personAId: 3, personBId: 10, ended: true },
        { id: 21, type: 'partner', personAId: 3, personBId: 4 },
        parent(3, 11, 22),
        parent(10, 11, 23),
      ],
    };
    return { kinship: new Kinship(graph), focus: 6 };
  }

  it('shows the ex on the left and the current partner on the right of the same person', () => {
    const { kinship: k } = withEx();
    const layout = buildFamilyTree(k, 6, defaultExpansion(k, 6))!;
    const x = (name: string) => layout.nodes.find((node) => node.person.firstName === name)!.x;
    expect(x('Ewa')).toBeLessThan(x('Piotr'));
    expect(x('Piotr')).toBeLessThan(x('Anna'));
    const row = (name: string) => layout.nodes.find((node) => node.person.firstName === name)!.y;
    expect(row('Ewa')).toBe(row('Piotr'));
  });

  it('draws the link to an ex as dashes, not as one solid line', () => {
    const { kinship: k } = withEx();
    const layout = buildFamilyTree(k, 6, defaultExpansion(k, 6))!;
    const piotr = layout.nodes.find((node) => node.person.firstName === 'Piotr')!;
    const ewa = layout.nodes.find((node) => node.person.firstName === 'Ewa')!;
    const midY = piotr.y + piotr.height / 2;
    const between = layout.lines.filter(
      (line) => line.height === 1 && line.y === midY && line.x >= ewa.x + ewa.width && line.x + line.width <= piotr.x,
    );
    expect(between.length).toBeGreaterThan(1);
    expect(Math.max(...between.map((line) => line.width))).toBeLessThan(piotr.x - (ewa.x + ewa.width));
  });

  it('knows who is no longer together', () => {
    const { kinship: k } = withEx();
    expect(k.partnershipEnded(3, 10)).toBe(true);
    expect(k.partnershipEnded(10, 3)).toBe(true);
    expect(k.partnershipEnded(3, 4)).toBe(false);
  });
});

describe('expandGeneration', () => {
  it('opens one more generation at the top, then at the bottom', () => {
    const k = new Kinship(sampleGraph());
    let expansion = defaultExpansion(k, 6);
    let layout = buildFamilyTree(k, 6, expansion)!;
    expect(canExpandGeneration(layout, 'up')).toBe(true);
    expansion = expandGeneration(layout, expansion, 'up');
    layout = buildFamilyTree(k, 6, expansion)!;
    expect(layout.nodes.map((node) => node.person.firstName)).toContain('Stefan');
    expect(canExpandGeneration(layout, 'up')).toBe(false);
  });
});
