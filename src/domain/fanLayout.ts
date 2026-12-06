import type { Kinship } from './kinship';
import type { Person, PersonId } from './models';

/**
 * Ancestor fan (half circle): the focus person in the centre, parents in the
 * first ring, grandparents in the second, and so on. Father's line on the
 * left, mother's on the right, so both sides are visible at once.
 */

export interface FanSlot {
  generation: number;
  /** Position within the generation, 0 = leftmost (paternal) slot. */
  index: number;
  person?: Person;
  /** Angles in radians: π is the left end of the arc, 0 the right end. */
  startAngle: number;
  endAngle: number;
  /** Radii as fractions of the fan radius (0 = centre, 1 = outer edge). */
  inner: number;
  outer: number;
}

export const FAN_GENERATIONS = 5;

/** Ring boundaries as fractions of the radius; the centre is a little larger. */
const RING_EDGES = [0, 0.22, 0.42, 0.61, 0.8, 1];

export function buildFanSlots(kinship: Kinship, focusId: PersonId, generations = FAN_GENERATIONS): FanSlot[] {
  const slots: FanSlot[] = [];
  let row: (Person | undefined)[] = [kinship.person(focusId)];

  for (let generation = 0; generation < generations; generation++) {
    const span = Math.PI / row.length;
    row.forEach((person, index) => {
      const startAngle = Math.PI - index * span;
      slots.push({
        generation,
        index,
        person,
        startAngle,
        endAngle: startAngle - span,
        inner: RING_EDGES[generation],
        outer: RING_EDGES[generation + 1],
      });
    });
    row = row.flatMap((person) => (person ? fatherAndMother(kinship, person.id) : [undefined, undefined]));
  }
  return slots;
}

/** [father, mother]; a parent of unknown sex fills whichever slot is free. */
function fatherAndMother(kinship: Kinship, id: PersonId): [Person | undefined, Person | undefined] {
  const parents = kinship.parents(id).slice(0, 2);
  let father = parents.find((parent) => parent.sex === 'male');
  let mother = parents.find((parent) => parent.sex === 'female');
  for (const parent of parents) {
    if (parent === father || parent === mother) continue;
    if (!father) father = parent;
    else if (!mother) mother = parent;
  }
  return [father, mother];
}

/**
 * Which slot lies under a point. `x`/`y` are relative to the fan centre in
 * pixels (y grows downwards, as on screen); `radius` is the fan radius.
 */
export function slotAt(slots: readonly FanSlot[], x: number, y: number, radius: number): FanSlot | undefined {
  if (y > 0) return undefined; // below the half circle
  const distance = Math.hypot(x, y) / radius;
  const angle = Math.atan2(-y, x);
  return slots.find(
    (slot) => distance >= slot.inner && distance < slot.outer && angle <= slot.startAngle && angle >= slot.endAngle,
  );
}
