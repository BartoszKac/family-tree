import { Kinship } from '@/domain/kinship';
import type { FamilyGraph, NewLifeEvent, NewPerson, Person, PersonId, RelativeKind } from '@/domain/models';
import { planRelationships } from '@/domain/relativePlan';
import type { Repositories } from '@/data/repositories';
import { yearOf } from '@/domain/dates';

/**
 * Use cases of the app. Screens call these instead of talking to
 * repositories directly, so business rules stay out of the UI.
 */

export interface FamilySnapshot {
  graph: FamilyGraph;
  centralId: PersonId | null;
}

export async function loadFamily(repos: Repositories): Promise<FamilySnapshot> {
  const [people, relationships, centralId] = await Promise.all([
    repos.people.getAll(),
    repos.relationships.getAll(),
    repos.settings.getCentralPersonId(),
  ]);
  const graph: FamilyGraph = { people: new Map(people.map((p) => [p.id, p])), relationships };
  const validCentral = centralId !== null && graph.people.has(centralId) ? centralId : (people[0]?.id ?? null);
  return { graph, centralId: validCentral };
}

/** Attachment chosen in a form: a portrait photo or a document scan. */
export interface Attachment {
  uri: string;
  kind: 'photo' | 'document';
}

async function saveAttachment(repos: Repositories, person: Person, attachment?: Attachment): Promise<void> {
  if (!attachment) return;
  await repos.media.create({
    personId: person.id,
    uri: attachment.uri,
    kind: attachment.kind,
    year: yearOf(person.birthDate),
  });
}

function withPortrait(person: NewPerson, attachment?: Attachment): NewPerson {
  return attachment?.kind === 'photo' ? { ...person, photoUri: attachment.uri } : person;
}

/** First run: creates the person the whole tree is centred on ("Ty"). */
export async function createCentralPerson(
  repos: Repositories,
  draft: NewPerson,
  attachment?: Attachment,
): Promise<Person> {
  let created: Person | undefined;
  await repos.transaction(async () => {
    created = await repos.people.create(withPortrait(draft, attachment));
    await saveAttachment(repos, created, attachment);
    await repos.settings.setCentralPersonId(created.id);
  });
  return created!;
}

export async function addRelative(
  repos: Repositories,
  graph: FamilyGraph,
  anchorId: PersonId,
  kind: RelativeKind,
  draft: NewPerson,
  attachment?: Attachment,
): Promise<Person> {
  const kinship = new Kinship(graph);
  planRelationships(kinship, anchorId, kind, -1); // fail fast before writing

  let created: Person | undefined;
  await repos.transaction(async () => {
    created = await repos.people.create(withPortrait(draft, attachment));
    for (const relationship of planRelationships(kinship, anchorId, kind, created.id)) {
      await repos.relationships.create(relationship);
    }
    await saveAttachment(repos, created, attachment);
  });
  return created!;
}

export async function updatePerson(repos: Repositories, person: Person, attachment?: Attachment): Promise<void> {
  const updated = attachment?.kind === 'photo' ? { ...person, photoUri: attachment.uri } : person;
  await repos.transaction(async () => {
    await repos.people.update(updated);
    await saveAttachment(repos, updated, attachment);
  });
}

export async function addEvent(repos: Repositories, event: NewLifeEvent): Promise<void> {
  await repos.events.create(event);
}
