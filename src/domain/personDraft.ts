import { formatDate, parseUserDate } from './dates';
import type { NewPerson, Person, Sex } from './models';

/** Raw text of the person form, exactly as typed. */
export interface PersonDraft {
  firstName: string;
  lastName: string;
  maidenName: string;
  shortNote: string;
  sex: Sex;
  birthDate: string;
  birthPlace: string;
  isLiving: boolean;
  deathDate: string;
  notes: string;
}

export type DraftErrors = Partial<Record<'firstName' | 'birthDate' | 'deathDate', string>>;

export const EMPTY_DRAFT: PersonDraft = {
  firstName: '',
  lastName: '',
  maidenName: '',
  shortNote: '',
  sex: 'other',
  birthDate: '',
  birthPlace: '',
  isLiving: true,
  deathDate: '',
  notes: '',
};

const DATE_HINT = 'Wpisz rok (1965) albo pełną datę (14.03.1997).';

export function validateDraft(draft: PersonDraft): DraftErrors {
  const errors: DraftErrors = {};
  // Old records often know only the surname, so one of the two names is enough.
  if (draft.firstName.trim() === '' && draft.lastName.trim() === '') errors.firstName = 'Podaj imię albo nazwisko.';
  if (parseUserDate(draft.birthDate) === null) errors.birthDate = DATE_HINT;
  if (!draft.isLiving && parseUserDate(draft.deathDate) === null) errors.deathDate = DATE_HINT;

  const born = parseUserDate(draft.birthDate);
  const died = draft.isLiving ? undefined : parseUserDate(draft.deathDate);
  if (!errors.deathDate && born && died && died.slice(0, 4) < born.slice(0, 4)) {
    errors.deathDate = 'Data śmierci nie może być wcześniejsza niż urodzenia.';
  }
  return errors;
}

const clean = (text: string): string | undefined => text.trim() || undefined;

/** Converts a valid draft to a person. Call validateDraft first. */
export function draftToPerson(draft: PersonDraft): NewPerson {
  return {
    firstName: draft.firstName.trim(),
    lastName: draft.lastName.trim(),
    maidenName: clean(draft.maidenName),
    shortNote: clean(draft.shortNote),
    sex: draft.sex,
    birthDate: parseUserDate(draft.birthDate) ?? undefined,
    birthPlace: clean(draft.birthPlace),
    isLiving: draft.isLiving,
    deathDate: draft.isLiving ? undefined : (parseUserDate(draft.deathDate) ?? undefined),
    notes: clean(draft.notes),
  };
}

export function personToDraft(person: Person): PersonDraft {
  return {
    firstName: person.firstName,
    lastName: person.lastName,
    maidenName: person.maidenName ?? '',
    shortNote: person.shortNote ?? '',
    sex: person.sex,
    birthDate: formatDate(person.birthDate) ?? '',
    birthPlace: person.birthPlace ?? '',
    isLiving: person.isLiving,
    deathDate: formatDate(person.deathDate) ?? '',
    notes: person.notes ?? '',
  };
}
