import { parseUserDate } from '../dates';
import type { FuzzyDate } from '../models';

/**
 * Facts people typed into the free-text "short note" of Quick Family Tree,
 * e.g. "1 żona Ślub 21.09.1936, cm. Baćkowice" or "ur. Żerniki".
 * Only unambiguous patterns are read; the note itself is always kept as typed.
 */
export interface ShortNoteFacts {
  marriageDate?: FuzzyDate;
  birthPlace?: string;
}

// \b is ASCII-only in JS, so "Ś" needs an explicit start-or-space boundary.
const MARRIAGE = /(?:^|\s)ślub\s+(\d{1,2}\.\d{1,2}\.\d{4}|\d{4})\b/iu;
/** "ur." followed by a capitalised place name, up to a comma or another abbreviation. */
const BIRTH_PLACE = /(?:^|\s)ur\.\s*(\p{Lu}[\p{L} -]*?)\s*(?=$|[,;]|\s\p{Ll}+\.)/u;

export function shortNoteFacts(note: string): ShortNoteFacts {
  const facts: ShortNoteFacts = {};

  const marriage = MARRIAGE.exec(note);
  const marriageDate = marriage ? parseUserDate(marriage[1]) : undefined;
  if (marriageDate) facts.marriageDate = marriageDate;

  const birthPlace = BIRTH_PLACE.exec(note)?.[1]?.trim();
  if (birthPlace) facts.birthPlace = birthPlace;

  return facts;
}
