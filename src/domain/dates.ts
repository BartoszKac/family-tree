import type { FuzzyDate } from './models';

const YEAR = /^(\d{4})$/;
const ISO = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/;
const POLISH_FULL = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/;
const POLISH_MONTH = /^(\d{1,2})[./-](\d{4})$/;

const pad = (value: number): string => String(value).padStart(2, '0');

function isValidDay(year: number, month: number, day: number): boolean {
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function build(year: number, month?: number, day?: number): FuzzyDate | null {
  if (month === undefined) return String(year);
  if (month < 1 || month > 12) return null;
  if (day === undefined) return `${year}-${pad(month)}`;
  if (!isValidDay(year, month, day)) return null;
  return `${year}-${pad(month)}-${pad(day)}`;
}

/**
 * Parses what a user typed: "1997", "03.1997", "14.03.1997" or "1997-03-14".
 * Returns undefined for empty input and null when the text is not a date.
 */
export function parseUserDate(input: string): FuzzyDate | null | undefined {
  const text = input.trim();
  if (text === '') return undefined;

  const year = YEAR.exec(text);
  if (year) return build(Number(year[1]));

  const iso = ISO.exec(text);
  if (iso) {
    return build(
      Number(iso[1]),
      Number(iso[2]),
      iso[3] ? Number(iso[3]) : undefined,
    );
  }

  const full = POLISH_FULL.exec(text);
  if (full) return build(Number(full[3]), Number(full[2]), Number(full[1]));

  const month = POLISH_MONTH.exec(text);
  if (month) return build(Number(month[2]), Number(month[1]));

  return null;
}

/** Formats a fuzzy date the Polish way: "14.03.1997", "03.1997" or "1997". */
export function formatDate(date: FuzzyDate | undefined): string | undefined {
  if (!date) return undefined;
  const [year, month, day] = date.split('-');
  if (day) return `${day}.${month}.${year}`;
  if (month) return `${month}.${year}`;
  return year;
}

export function yearOf(date: FuzzyDate | undefined): number | undefined {
  if (!date) return undefined;
  const year = Number(date.slice(0, 4));
  return Number.isFinite(year) ? year : undefined;
}

export const UNKNOWN_DATE = 'Data nieznana';
