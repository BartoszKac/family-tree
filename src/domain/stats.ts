import { yearOf } from './dates';
import type { Kinship } from './kinship';
import type { FamilyGraph } from './models';
import { GENERATIONS, PEOPLE, plural } from './plural';

export interface TreeStats {
  peopleCount: number;
  generationCount: number;
  earliestYear?: number;
}

export function computeStats(graph: FamilyGraph, kinship: Kinship): TreeStats {
  const years = [...graph.people.values()]
    .map((person) => yearOf(person.birthDate))
    .filter((year): year is number => year !== undefined);

  return {
    peopleCount: graph.people.size,
    generationCount: kinship.generationCount(),
    earliestYear: years.length > 0 ? Math.min(...years) : undefined,
  };
}

/** "48 osób · 5 pokoleń · od 1868 r." */
export function formatStats(stats: TreeStats): string {
  const parts = [
    `${stats.peopleCount} ${plural(stats.peopleCount, PEOPLE)}`,
    `${stats.generationCount} ${plural(stats.generationCount, GENERATIONS)}`,
  ];
  if (stats.earliestYear !== undefined) parts.push(`od ${stats.earliestYear} r.`);
  return parts.join(' · ');
}
