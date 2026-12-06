import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import type { LifeEvent, Media, PersonId } from '@/domain/models';
import { useFamily } from '@/state/FamilyProvider';

interface PersonRecords {
  events: LifeEvent[];
  media: Media[];
  loading: boolean;
}

/** Events and media of one person, refreshed whenever the screen gains focus. */
export function usePersonRecords(personId: PersonId): PersonRecords {
  const { repos } = useFamily();
  const [state, setState] = useState<PersonRecords>({ events: [], media: [], loading: true });

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([repos.events.getForPerson(personId), repos.media.getForPerson(personId)])
        .then(([events, media]) => {
          if (active) setState({ events, media, loading: false });
        })
        .catch(() => {
          if (active) setState({ events: [], media: [], loading: false });
        });
      return () => {
        active = false;
      };
    }, [repos, personId]),
  );

  return state;
}
