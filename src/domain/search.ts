import type { Person } from './models';
import { isUnnamed } from './names';

/** Lower-case text without Polish diacritics, for forgiving search. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

/** People whose names or short note contain every word of the query, sorted by surname; unnamed people last. */
export function searchPeople(people: Iterable<Person>, query: string): Person[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  const matches = [...people].filter((person) => {
    const haystack = normalize(`${person.firstName} ${person.lastName} ${person.maidenName ?? ''} ${person.shortNote ?? ''}`);
    return words.every((word) => haystack.includes(word));
  });
  return matches.sort(
    (a, b) =>
      Number(isUnnamed(a)) - Number(isUnnamed(b)) ||
      a.lastName.localeCompare(b.lastName, 'pl') ||
      a.firstName.localeCompare(b.firstName, 'pl'),
  );
}
