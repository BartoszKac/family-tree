import type { Kinship } from './kinship';
import type { Person, PersonId } from './models';
import { fullName } from './names';

export interface GenerationSection {
  /** Generations relative to the focus: -2 grandparents, 0 focus, 1 children. */
  offset: number;
  title: string;
  people: Person[];
}

const ANCESTOR_TITLES = ['Rodzice', 'Dziadkowie', 'Pradziadkowie', 'Prapradziadkowie'];
const DESCENDANT_TITLES = ['Dzieci', 'Wnuki', 'Prawnuki', 'Praprawnuki'];

/** Ancestors and descendants of the focus person, one section per generation. */
export function buildGenerationSections(kinship: Kinship, focusId: PersonId, up = 4, down = 3): GenerationSection[] {
  const focus = kinship.person(focusId);
  if (!focus) return [];

  const sections: GenerationSection[] = [];
  let ancestors: Person[] = [focus];
  for (let level = 1; level <= up; level++) {
    ancestors = unique(ancestors.flatMap((person) => kinship.orderedParents(person.id)));
    if (ancestors.length === 0) break;
    sections.unshift({ offset: -level, title: ANCESTOR_TITLES[level - 1], people: ancestors });
  }

  const partners = kinship.partners(focusId);
  sections.push({
    offset: 0,
    title: `${fullName(focus)}, rodzeństwo i partnerzy`,
    people: [focus, ...kinship.siblings(focusId), ...partners],
  });

  let descendants: Person[] = [focus];
  for (let level = 1; level <= down; level++) {
    descendants = unique(descendants.flatMap((person) => kinship.children(person.id)));
    if (descendants.length === 0) break;
    sections.push({ offset: level, title: DESCENDANT_TITLES[level - 1], people: descendants });
  }
  return sections;
}

function unique(people: Person[]): Person[] {
  return [...new Map(people.map((person) => [person.id, person])).values()];
}
