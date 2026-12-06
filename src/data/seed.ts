import type { EventType, NewPerson, Sex } from '@/domain/models';

import type { Repositories } from './repositories';

/** Sample family shown on first start: the Kowalski and Wiśniewski families. */

type SeedKey =
  | 'jan' | 'maria' | 'stanislaw' | 'helena'
  | 'piotr' | 'anna' | 'aleksandra' | 'michal';

const person = (
  firstName: string,
  lastName: string,
  sex: Sex,
  details: Partial<NewPerson> = {},
): NewPerson => ({ firstName, lastName, sex, isLiving: !details.deathDate, ...details });

const PEOPLE: Record<SeedKey, NewPerson> = {
  jan: person('Jan', 'Kowalski', 'male', { birthDate: '1938', deathDate: '2011', birthPlace: 'Tarnów' }),
  maria: person('Maria', 'Kowalska', 'female', { maidenName: 'Nowak', birthDate: '1941', birthPlace: 'Bochnia' }),
  stanislaw: person('Stanisław', 'Wiśniewski', 'male', { birthDate: '1935', deathDate: '2004', birthPlace: 'Kielce' }),
  helena: person('Helena', 'Wiśniewska', 'female', { birthDate: '1940', deathDate: '2019', birthPlace: 'Radom' }),
  piotr: person('Piotr', 'Kowalski', 'male', { birthDate: '1965', birthPlace: 'Kraków' }),
  anna: person('Anna', 'Kowalska', 'female', { maidenName: 'Wiśniewska', birthDate: '1968' }),
  aleksandra: person('Aleksandra', 'Kowalska', 'female', { birthDate: '1994' }),
  michal: person('Michał', 'Kowalski', 'male', { birthDate: '1997-03-14', birthPlace: 'Kraków' }),
};

const PARENTS: readonly [SeedKey, SeedKey][] = [
  ['jan', 'piotr'], ['maria', 'piotr'],
  ['stanislaw', 'anna'], ['helena', 'anna'],
  ['piotr', 'aleksandra'], ['anna', 'aleksandra'],
  ['piotr', 'michal'], ['anna', 'michal'],
];

const PARTNERS: readonly [SeedKey, SeedKey][] = [
  ['jan', 'maria'], ['stanislaw', 'helena'], ['piotr', 'anna'],
];

const MICHAL_EVENTS: readonly { type: EventType; date: string; place: string; description?: string }[] = [
  { type: 'birth', date: '1997-03-14', place: 'Szpital im. Żeromskiego, Kraków' },
  { type: 'baptism', date: '1997', place: 'Parafia św. Floriana, Kraków' },
  { type: 'school', date: '2016', place: 'V LO, Kraków', description: 'Matura' },
];

/** Creates the sample family once, on the very first start of the app. */
export async function seedSampleFamilyOnce(repos: Repositories): Promise<void> {
  if (await repos.settings.isSampleSeeded()) return;
  await repos.transaction(async () => {
    const ids = {} as Record<SeedKey, number>;
    for (const key of Object.keys(PEOPLE) as SeedKey[]) {
      ids[key] = (await repos.people.create(PEOPLE[key])).id;
    }
    for (const [a, b] of PARENTS) {
      await repos.relationships.create({ type: 'parent', personAId: ids[a], personBId: ids[b] });
    }
    for (const [a, b] of PARTNERS) {
      await repos.relationships.create({ type: 'partner', personAId: ids[a], personBId: ids[b] });
    }
    for (const event of MICHAL_EVENTS) {
      await repos.events.create({ ...event, personId: ids.michal });
    }
    await repos.settings.setCentralPersonId(ids.michal);
    await repos.settings.markSampleSeeded();
  });
}
