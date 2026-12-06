import type { Kinship } from './kinship';
import type { Person, PersonId } from './models';

/**
 * Geometry of the browsable family tree. Which people are visible is decided
 * by an {@link Expansion}: a person's parents appear when their "up" flag is
 * set, their children (and the children's other parents) when "down" is set.
 * Lines are axis-aligned 1px rectangles: no curves.
 */

export const TREE_METRICS = {
  cardWidth: 170,
  cardHeight: 68,
  /** Space between the two cards of a couple. */
  coupleGap: 30,
  /** Space between neighbouring groups in one generation. */
  blockGap: 28,
  rowGap: 64,
  padding: 32,
} as const;

const M = TREE_METRICS;
const ROW_HEIGHT = M.cardHeight + M.rowGap;
const RELAXATION_PASSES = 6;

export interface Expansion {
  up: ReadonlySet<PersonId>;
  down: ReadonlySet<PersonId>;
}

export type Direction = 'up' | 'down';

export interface TreeNode {
  person: Person;
  x: number;
  y: number;
  width: number;
  height: number;
  /** Relatives that exist in each direction, shown or not. */
  parentCount: number;
  childCount: number;
  upOpen: boolean;
  downOpen: boolean;
}

/** A 1px line drawn as a thin rectangle. */
export interface TreeLine {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TreeLayout {
  focusId: PersonId;
  nodes: TreeNode[];
  lines: TreeLine[];
  width: number;
  height: number;
}

/** Parents, grandparents and siblings of the focus person, plus their children. */
export function defaultExpansion(kinship: Kinship, focusId: PersonId): Expansion {
  const parentIds = kinship.parents(focusId).map((parent) => parent.id);
  return {
    up: new Set([focusId, ...parentIds]),
    down: new Set([focusId, ...parentIds]),
  };
}

export function toggleExpansion(expansion: Expansion, id: PersonId, direction: Direction): Expansion {
  const flags = new Set(expansion[direction]);
  if (!flags.delete(id)) flags.add(id);
  return { ...expansion, [direction]: flags };
}

/**
 * Opens one more generation at the edge of the picture: the parents of everyone
 * in the top row ("up") or the children of everyone in the bottom row ("down").
 */
export function expandGeneration(layout: TreeLayout, expansion: Expansion, direction: Direction): Expansion {
  const flags = new Set(expansion[direction]);
  for (const node of edgeRow(layout, direction)) flags.add(node.person.id);
  return { ...expansion, [direction]: flags };
}

/** Whether there is anything left to open at that edge. */
export function canExpandGeneration(layout: TreeLayout, direction: Direction): boolean {
  return edgeRow(layout, direction).length > 0;
}

function edgeRow(layout: TreeLayout, direction: Direction): TreeNode[] {
  if (layout.nodes.length === 0) return [];
  const ys = layout.nodes.map((node) => node.y);
  const edgeY = direction === 'up' ? Math.min(...ys) : Math.max(...ys);
  return layout.nodes.filter((node) =>
    node.y === edgeY && (direction === 'up' ? node.parentCount > 0 && !node.upOpen : node.childCount > 0 && !node.downOpen),
  );
}

export function buildFamilyTree(kinship: Kinship, focusId: PersonId, expansion: Expansion): TreeLayout | null {
  if (!kinship.person(focusId)) return null;

  const generations = visibleGenerations(kinship, focusId, expansion);
  const blocks = buildBlocks(kinship, generations);
  placeBlocks(kinship, blocks, generations);

  const nodes = blocks.flatMap((block) => nodesOf(block, generations, kinship, expansion));
  const lines = linesFor(kinship, blocks, generations);
  return normalise(focusId, nodes, lines);
}

/** Generation (row) of every visible person: the focus person is 0, parents -1, children 1. */
function visibleGenerations(kinship: Kinship, focusId: PersonId, expansion: Expansion): Map<PersonId, number> {
  const generations = new Map<PersonId, number>([[focusId, 0]]);
  const queue: PersonId[] = [focusId];
  const show = (id: PersonId, generation: number) => {
    if (generations.has(id)) return;
    generations.set(id, generation);
    queue.push(id);
  };

  for (let next = 0; next < queue.length; next++) {
    const id = queue[next];
    const generation = generations.get(id)!;
    if (expansion.up.has(id)) {
      for (const parent of kinship.orderedParents(id)) show(parent.id, generation - 1);
    }
    if (expansion.down.has(id)) {
      for (const partner of kinship.partners(id)) show(partner.id, generation);
      for (const child of kinship.children(id)) {
        show(child.id, generation + 1);
        for (const otherParent of kinship.orderedParents(child.id)) show(otherParent.id, generation);
      }
    }
  }
  return generations;
}

/** People drawn side by side as a chain of partners (ex, person, current); a block moves as a whole. */
interface Block {
  people: Person[];
  generation: number;
  width: number;
  /** Centre of the block. */
  x: number;
}

function buildBlocks(kinship: Kinship, generations: Map<PersonId, number>): Block[] {
  const links = couplesOf(kinship, generations);
  const placed = new Set<PersonId>();
  const blocks: Block[] = [];

  const walk = (start: PersonId) => {
    const chain: PersonId[] = [start];
    placed.add(start);
    for (let current = start; ; ) {
      const next = [...(links.get(current) ?? [])].find((id) => !placed.has(id));
      if (next === undefined) break;
      chain.push(next);
      placed.add(next);
      current = next;
    }
    const people = chain.map((id) => kinship.person(id)!);
    const width = people.length * M.cardWidth + (people.length - 1) * M.coupleGap;
    blocks.push({ people, generation: generations.get(start)!, width, x: 0 });
  };

  // Chains start at their ends, former partners first so they end up on the left.
  const endsOf = (id: PersonId) => [...(links.get(id) ?? [])];
  const startsWithEx = (id: PersonId) => endsOf(id).some((other) => kinship.partnershipEnded(id, other));
  const candidates = [...generations.keys()];
  const ends = candidates.filter((id) => endsOf(id).length <= 1);
  ends.sort((a, b) => Number(startsWithEx(b)) - Number(startsWithEx(a)));
  for (const id of ends) if (!placed.has(id)) walk(id);
  for (const id of candidates) if (!placed.has(id)) walk(id);
  return blocks;
}

/** Visible pairs standing in one generation: partners, and the two parents of a visible child. */
function couplesOf(kinship: Kinship, generations: Map<PersonId, number>): Map<PersonId, Set<PersonId>> {
  const links = new Map<PersonId, Set<PersonId>>();
  const link = (a: PersonId, b: PersonId) => {
    if (a === b) return;
    if (!links.has(a)) links.set(a, new Set());
    if (!links.has(b)) links.set(b, new Set());
    links.get(a)!.add(b);
    links.get(b)!.add(a);
  };
  for (const [id, generation] of generations) {
    for (const partner of kinship.partners(id)) {
      if (generations.get(partner.id) === generation) link(id, partner.id);
    }
    const parents = kinship.orderedParents(id).filter((parent) => generations.get(parent.id) === generation - 1);
    if (parents.length >= 2) link(parents[0].id, parents[1].id);
  }
  return links;
}

/** Orders and spaces each generation so that families sit under and over each other. */
function placeBlocks(kinship: Kinship, blocks: Block[], generations: Map<PersonId, number>): void {
  const blockOf = new Map<PersonId, Block>();
  for (const block of blocks) for (const person of block.people) blockOf.set(person.id, block);

  const above = new Map<Block, Set<Block>>();
  const below = new Map<Block, Set<Block>>();
  for (const block of blocks) {
    above.set(block, new Set());
    below.set(block, new Set());
  }
  for (const [id, generation] of generations) {
    const child = blockOf.get(id)!;
    for (const parent of kinship.parents(id)) {
      if (generations.get(parent.id) !== generation - 1) continue;
      const parentBlock = blockOf.get(parent.id)!;
      above.get(child)!.add(parentBlock);
      below.get(parentBlock)!.add(child);
    }
  }

  const rows = new Map<number, Block[]>();
  for (const block of blocks) rows.set(block.generation, [...(rows.get(block.generation) ?? []), block]);
  const levels = [...rows.keys()].sort((a, b) => a - b);
  for (const level of levels) packRow(rows.get(level)!, new Map(rows.get(level)!.map((block) => [block, block.x])));

  const sweep = (order: number[], anchors: Map<Block, Set<Block>>) => {
    for (const level of order) {
      const row = rows.get(level)!;
      const desired = new Map<Block, number>();
      for (const block of row) {
        const related = [...anchors.get(block)!];
        desired.set(block, related.length > 0 ? mean(related.map((other) => other.x)) : block.x);
      }
      row.sort((a, b) => desired.get(a)! - desired.get(b)! || byBirth(a, b));
      packRow(row, desired);
    }
  };
  for (let pass = 0; pass < RELAXATION_PASSES; pass++) {
    sweep(levels.slice(1), above);
    sweep([...levels].reverse().slice(1), below);
  }
}

/**
 * Spreads a row left to right without overlaps while keeping every block as
 * close as possible to where it wants to be (isotonic regression on offsets).
 */
function packRow(row: Block[], desired: Map<Block, number>): void {
  const offsets: number[] = [];
  let offset = 0;
  row.forEach((block, index) => {
    if (index > 0) offset += (row[index - 1].width + block.width) / 2 + M.blockGap;
    offsets.push(offset);
  });

  const clusters: { sum: number; count: number }[] = [];
  row.forEach((block, index) => {
    clusters.push({ sum: desired.get(block)! - offsets[index], count: 1 });
    while (clusters.length > 1) {
      const last = clusters[clusters.length - 1];
      const before = clusters[clusters.length - 2];
      if (before.sum / before.count <= last.sum / last.count) break;
      before.sum += last.sum;
      before.count += last.count;
      clusters.pop();
    }
  });

  let index = 0;
  for (const cluster of clusters) {
    for (let i = 0; i < cluster.count; i++, index++) row[index].x = offsets[index] + cluster.sum / cluster.count;
  }
}

const mean = (values: number[]): number => values.reduce((sum, value) => sum + value, 0) / values.length;

function byBirth(a: Block, b: Block): number {
  const birth = (block: Block) => block.people[0].birthDate ?? '9999';
  return birth(a).localeCompare(birth(b)) || a.people[0].id - b.people[0].id;
}

function nodesOf(
  block: Block,
  generations: Map<PersonId, number>,
  kinship: Kinship,
  expansion: Expansion,
): TreeNode[] {
  const left = block.x - block.width / 2;
  return block.people.map((person, index) => ({
    person,
    x: left + index * (M.cardWidth + M.coupleGap),
    y: generations.get(person.id)! * ROW_HEIGHT,
    width: M.cardWidth,
    height: M.cardHeight,
    parentCount: kinship.parents(person.id).length,
    childCount: kinship.children(person.id).length,
    upOpen: expansion.up.has(person.id),
    downOpen: expansion.down.has(person.id),
  }));
}

const DASH = 6;
const DASH_GAP = 5;
/** Distance of the first child bus below the parents, and between buses of one block. */
const BUS_OFFSET = 14;
const BUS_STEP = 10;
const BUS_LEVELS = 4;

/** Couple links (dashed once the couple has split up) plus one bus per group of children with the same visible parents. */
function linesFor(kinship: Kinship, blocks: Block[], generations: Map<PersonId, number>): TreeLine[] {
  const lines: TreeLine[] = [];
  const hLine = (fromX: number, toX: number, y: number) => {
    if (toX > fromX) lines.push({ x: fromX, y, width: toX - fromX, height: 1 });
  };
  const dashed = (fromX: number, toX: number, y: number) => {
    for (let x = fromX; x < toX; x += DASH + DASH_GAP) hLine(x, Math.min(x + DASH, toX), y);
  };
  const vLine = (x: number, fromY: number, toY: number) => {
    if (toY > fromY) lines.push({ x, y: fromY, width: 1, height: toY - fromY });
  };

  const cardCentre = new Map<PersonId, number>();
  const slot = new Map<PersonId, { block: Block; index: number }>();
  for (const block of blocks) {
    const left = block.x - block.width / 2;
    block.people.forEach((person, index) => {
      cardCentre.set(person.id, left + index * (M.cardWidth + M.coupleGap) + M.cardWidth / 2);
      slot.set(person.id, { block, index });
    });
    for (let index = 0; index + 1 < block.people.length; index++) {
      const [a, b] = [block.people[index], block.people[index + 1]];
      const y = block.generation * ROW_HEIGHT + M.cardHeight / 2;
      const from = cardCentre.get(a.id)! + M.cardWidth / 2;
      const to = cardCentre.get(b.id)! - M.cardWidth / 2;
      if (kinship.partnershipEnded(a.id, b.id)) dashed(from, to, y);
      else hLine(from, to, y);
    }
  }

  const families = new Map<string, { parentIds: PersonId[]; childIds: PersonId[]; generation: number }>();
  for (const [childId, generation] of generations) {
    const parentIds = kinship
      .parents(childId)
      .map((parent) => parent.id)
      .filter((id) => generations.get(id) === generation - 1)
      .sort((a, b) => a - b);
    if (parentIds.length === 0) continue;
    const key = parentIds.join('-');
    const family = families.get(key) ?? { parentIds, childIds: [], generation: generation - 1 };
    family.childIds.push(childId);
    families.set(key, family);
  }

  const busesInBlock = new Map<Block, number>();
  for (const family of families.values()) {
    const parentY = family.generation * ROW_HEIGHT;
    const childY = (family.generation + 1) * ROW_HEIGHT;

    const first = slot.get(family.parentIds[0])!;
    const level = busesInBlock.get(first.block) ?? 0;
    busesInBlock.set(first.block, level + 1);
    const busY = parentY + M.cardHeight + BUS_OFFSET + (level % BUS_LEVELS) * BUS_STEP;

    const second = family.parentIds.length === 2 ? slot.get(family.parentIds[1])! : undefined;
    const together = second !== undefined && second.block === first.block && Math.abs(second.index - first.index) === 1;
    const drops = together
      ? [{ x: (cardCentre.get(family.parentIds[0])! + cardCentre.get(family.parentIds[1])!) / 2, fromY: parentY + M.cardHeight / 2 }]
      : family.parentIds.map((id) => ({ x: cardCentre.get(id)!, fromY: parentY + M.cardHeight }));
    const childXs = family.childIds.map((id) => cardCentre.get(id)!);

    for (const drop of drops) vLine(drop.x, drop.fromY, busY);
    const xs = [...drops.map((drop) => drop.x), ...childXs];
    hLine(Math.min(...xs), Math.max(...xs), busY);
    for (const x of childXs) vLine(x, busY, childY);
  }
  return lines;
}

/** Shifts everything so the top-left corner sits at the padding. */
function normalise(focusId: PersonId, nodes: TreeNode[], lines: TreeLine[]): TreeLayout {
  const minX = Math.min(...nodes.map((node) => node.x));
  const minY = Math.min(...nodes.map((node) => node.y));
  const maxX = Math.max(...nodes.map((node) => node.x + node.width));
  const maxY = Math.max(...nodes.map((node) => node.y + node.height));
  const dx = M.padding - minX;
  const dy = M.padding - minY;
  return {
    focusId,
    nodes: nodes.map((node) => ({ ...node, x: node.x + dx, y: node.y + dy })),
    lines: lines.map((line) => ({ ...line, x: line.x + dx, y: line.y + dy })),
    width: maxX - minX + M.padding * 2,
    height: maxY - minY + M.padding * 2,
  };
}
