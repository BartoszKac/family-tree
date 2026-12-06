import { formatDate, UNKNOWN_DATE, yearOf } from './dates';
import type { Person } from './models';

/** "1938–2011", "ur. 1941", "1912–?" or "Data nieznana". */
export function lifespan(person: Person): string {
  const born = yearOf(person.birthDate);
  const died = yearOf(person.deathDate);
  if (person.isLiving) return born ? `ur. ${born}` : UNKNOWN_DATE;
  if (!born && !died) return UNKNOWN_DATE;
  return `${born ?? '?'}–${died ?? '?'}`;
}

/** Card subtitle in the tree, e.g. "ur. 1965 · ojciec". */
export function cardSubtitle(person: Person, relation?: string): string {
  return [lifespan(person), relation].filter(Boolean).join(' · ');
}

/** "Kraków · 14.03.1997", falling back to "Data nieznana" for missing dates. */
export function birthLine(person: Person): string {
  return [person.birthPlace, formatDate(person.birthDate) ?? UNKNOWN_DATE].filter(Boolean).join(' · ');
}

/** "ur. 14.03.1997, Kraków" for the profile header. */
export function birthSentence(person: Person): string {
  const date = formatDate(person.birthDate);
  const born = date ? `ur. ${date}` : UNKNOWN_DATE;
  const parts = [[born, person.birthPlace].filter(Boolean).join(', ')];
  if (!person.isLiving) {
    const died = formatDate(person.deathDate);
    parts.push(died ? `zm. ${died}${person.deathPlace ? `, ${person.deathPlace}` : ''}` : 'zm. — data nieznana');
  }
  return parts.join(' · ');
}

/** Card number shown on the profile: "047". */
export function cardNumber(person: Person): string {
  return String(person.id).padStart(3, '0');
}
