import type { FuzzyDate } from '../models';

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/** "1997-03-14" -> "14 MAR 1997", "1997-03" -> "MAR 1997", "1997" -> "1997". */
export function toGedcomDate(date: FuzzyDate): string {
  const [year, month, day] = date.split('-');
  const monthName = month ? MONTHS[Number(month) - 1] : undefined;
  return [day ? String(Number(day)) : undefined, monthName, year].filter(Boolean).join(' ');
}

/**
 * Reads the useful part of a GEDCOM date. Qualifiers (ABT, BEF, AFT, EST,
 * CAL) are dropped; for ranges (BET x AND y, FROM x TO y) the first date wins.
 */
export function fromGedcomDate(value: string): FuzzyDate | undefined {
  const words = value
    .toUpperCase()
    .replace(/^(ABT|BEF|AFT|EST|CAL|BET|FROM|INT)\s+/, '')
    .split(/\s+(?:AND|TO)\s+/)[0]
    .trim()
    .split(/\s+/);

  const yearIndex = words.findIndex((word) => /^\d{3,4}$/.test(word));
  if (yearIndex < 0) return undefined;
  const year = words[yearIndex].padStart(4, '0');
  const monthIndex = MONTHS.indexOf(words[yearIndex - 1] ?? '');
  if (monthIndex < 0) return year;
  const month = String(monthIndex + 1).padStart(2, '0');
  const day = Number(words[yearIndex - 2]);
  return day >= 1 && day <= 31 ? `${year}-${month}-${String(day).padStart(2, '0')}` : `${year}-${month}`;
}
