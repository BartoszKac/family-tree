import { useState } from 'react';

import type { NewPerson } from '@/domain/models';
import { draftToPerson, EMPTY_DRAFT, validateDraft, type DraftErrors, type PersonDraft } from '@/domain/personDraft';

/**
 * Form state for a person card. Errors appear only after the first submit
 * attempt and then update as the user types.
 */
export function usePersonForm(initial: PersonDraft = EMPTY_DRAFT) {
  const [draft, setDraft] = useState<PersonDraft>(initial);
  const [submitted, setSubmitted] = useState(false);

  const errors: DraftErrors = submitted ? validateDraft(draft) : {};

  const setField = <K extends keyof PersonDraft>(key: K, value: PersonDraft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  /** Returns the person to save, or null when the form has errors. */
  const submit = (): NewPerson | null => {
    setSubmitted(true);
    const found = validateDraft(draft);
    return Object.keys(found).length === 0 ? draftToPerson(draft) : null;
  };

  return { draft, errors, setField, submit };
}

export type PersonForm = ReturnType<typeof usePersonForm>;
