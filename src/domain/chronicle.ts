import { EVENT_TYPE_LABELS, eventTitle } from './eventLabels';
import type { FuzzyDate, LifeEvent, Person, PersonId } from './models';

/**
 * Family-wide timeline and anniversaries, derived from people and their
 * life events.
 */

export interface ChronicleEntry {
  key: string;
  date: FuzzyDate;
  title: string;
  personId: PersonId;
  place?: string;
}

/** Births, deaths and all recorded events of everyone, newest first. */
export function buildChronicle(people: Iterable<Person>, events: readonly LifeEvent[]): ChronicleEntry[] {
  const entries: ChronicleEntry[] = [];
  const recorded = new Set(events.map((event) => `${event.personId}:${event.type}`));

  for (const person of people) {
    if (person.birthDate && !recorded.has(`${person.id}:birth`)) {
      entries.push({ key: `b${person.id}`, date: person.birthDate, title: EVENT_TYPE_LABELS.birth, personId: person.id, place: person.birthPlace });
    }
    if (person.deathDate && !recorded.has(`${person.id}:death`)) {
      entries.push({ key: `d${person.id}`, date: person.deathDate, title: EVENT_TYPE_LABELS.death, personId: person.id, place: person.deathPlace });
    }
  }
  for (const event of events) {
    if (!event.date) continue;
    entries.push({ key: `e${event.id}`, date: event.date, title: eventTitle(event), personId: event.personId, place: event.place || undefined });
  }
  return entries.sort((a, b) => b.date.localeCompare(a.date));
}

export interface Anniversary {
  personId: PersonId;
  kind: 'birthday' | 'death';
  /** Days from today; 0 means today. */
  daysAway: number;
  /** Age reached (birthday) or years since death. */
  years: number;
  date: Date;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Birthdays of the living and death anniversaries within the next `withinDays` days. */
export function upcomingAnniversaries(people: Iterable<Person>, today: Date, withinDays = 60): Anniversary[] {
  const start = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const result: Anniversary[] = [];

  const consider = (personId: PersonId, kind: Anniversary['kind'], date: FuzzyDate | undefined) => {
    const parts = date?.split('-').map(Number);
    if (!parts || parts.length < 3) return; // needs a full date
    const [year, month, day] = parts;
    let next = Date.UTC(today.getFullYear(), month - 1, day);
    if (next < start) next = Date.UTC(today.getFullYear() + 1, month - 1, day);
    const daysAway = Math.round((next - start) / DAY_MS);
    if (daysAway > withinDays) return;
    const nextDate = new Date(next);
    result.push({ personId, kind, daysAway, years: nextDate.getUTCFullYear() - year, date: nextDate });
  };

  for (const person of people) {
    if (person.isLiving) consider(person.id, 'birthday', person.birthDate);
    else consider(person.id, 'death', person.deathDate);
  }
  return result.sort((a, b) => a.daysAway - b.daysAway);
}
