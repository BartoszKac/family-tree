import { useRef } from 'react';

import type { PersonId } from '@/domain/models';

const DOUBLE_TAP_MS = 300;

/** One tap selects a person; a second tap on the same person soon after focuses them. */
export function useTapHandler(onSelect: (id: PersonId) => void, onFocus: (id: PersonId) => void) {
  const lastTap = useRef<{ id: PersonId; time: number } | null>(null);

  return (id: PersonId) => {
    const now = Date.now();
    const previous = lastTap.current;
    lastTap.current = { id, time: now };
    if (previous && previous.id === id && now - previous.time < DOUBLE_TAP_MS) {
      lastTap.current = null;
      onFocus(id);
    } else {
      onSelect(id);
    }
  };
}
