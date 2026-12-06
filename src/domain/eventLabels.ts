import type { EventType, LifeEvent } from './models';

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  birth: 'Narodziny',
  baptism: 'Chrzest',
  marriage: 'Ślub',
  school: 'Szkoła',
  move: 'Przeprowadzka',
  death: 'Zgon',
  other: 'Inne',
};

export const EVENT_TYPES = Object.keys(EVENT_TYPE_LABELS) as EventType[];

/** Title in the life timeline: the description if given, else the type. */
export function eventTitle(event: LifeEvent): string {
  return event.description?.trim() || EVENT_TYPE_LABELS[event.type];
}
