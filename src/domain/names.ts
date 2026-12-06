import type { Person } from './models';

type Named = Pick<Person, 'firstName' | 'lastName'> & Partial<Pick<Person, 'sex'>>;

/** Placeholder people (e.g. an unknown parent added to link children) have no name at all. */
export function isUnnamed(person: Pick<Person, 'firstName' | 'lastName'>): boolean {
  return person.firstName.trim() === '' && person.lastName.trim() === '';
}

function unknownName(sex: Person['sex'] | undefined): string {
  if (sex === 'female') return 'Nieznana';
  if (sex === 'male') return 'Nieznany';
  return 'Osoba nieznana';
}

export function fullName(person: Named): string {
  if (isUnnamed(person)) return unknownName(person.sex);
  return [person.firstName, person.lastName].filter(Boolean).join(' ');
}

/** The name on small cards: first name, else surname, else a placeholder. */
export function shortName(person: Named): string {
  return person.firstName.trim() || person.lastName.trim() || unknownName(person.sex);
}

export function initials(person: Pick<Person, 'firstName' | 'lastName'>): string {
  const letters = [person.firstName, person.lastName]
    .map((part) => part.trim().charAt(0))
    .filter(Boolean);
  return letters.join('').toUpperCase() || '?';
}

const PLURAL_RULES: readonly [RegExp, string][] = [
  [/(dz)k[ia]$/i, '$1cy'],
  [/ck[ia]$/i, 'ccy'],
  [/sk[ia]$/i, 'scy'],
];

/**
 * Turns a surname into the name of the family, e.g. "Kowalski" -> "Kowalscy",
 * "Nowak" -> "Nowakowie". Covers the common Polish patterns.
 */
export function familyName(lastName: string): string {
  const name = lastName.trim();
  if (name === '') return 'Twoja rodzina';
  for (const [pattern, replacement] of PLURAL_RULES) {
    if (pattern.test(name)) return name.replace(pattern, replacement);
  }
  if (/a$/i.test(name)) return `${name.slice(0, -1)}owie`;
  return `${name}owie`;
}
