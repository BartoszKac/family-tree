import JSZip from 'jszip';

import { shareGeneratedFile } from '@/data/fileSharing';
import { readPickedFile } from '@/data/mediaStorage';
import type { Repositories } from '@/data/repositories';
import { writeFtt } from '@/domain/export/fttWriter';
import { writeGedcom } from '@/domain/gedcom/gedcomWriter';
import { facePathFor } from '@/domain/import/fttParser';
import type { FamilyGraph, PersonId } from '@/domain/models';

const ARCHIVE_FOLDER = 'Korzenie';

function datedName(extension: string): string {
  const today = new Date().toISOString().slice(0, 10);
  return `korzenie-${today}.${extension}`;
}

/**
 * Backup in the ".ftz" format: the tree plus portraits. It can be imported
 * back here or opened in the "Quick Family Tree" app. The same archive can be
 * saved as ".zip", which phones and messengers handle more readily.
 */
export async function exportFtz(
  graph: FamilyGraph,
  centralId: PersonId | null,
  extension: 'ftz' | 'zip' = 'ftz',
): Promise<void> {
  const zip = new JSZip();
  const folder = zip.folder(ARCHIVE_FOLDER)!;
  folder.file('node.ftt', writeFtt(graph, centralId));

  for (const person of graph.people.values()) {
    if (!person.photoUri) continue;
    try {
      folder.file(facePathFor(person.id), await readPickedFile(person.photoUri));
    } catch {
      // A missing photo file must not block the whole backup.
    }
  }

  const bytes = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
  await shareGeneratedFile(datedName(extension), bytes, 'application/zip');
}

/** GEDCOM 5.5.1, readable by MyHeritage, Ancestry, FamilySearch, Gramps… */
export async function exportGedcom(repos: Repositories, graph: FamilyGraph, centralId: PersonId | null): Promise<void> {
  const events = await repos.events.getAll();
  await shareGeneratedFile(datedName('ged'), writeGedcom({ graph, events, centralId }), 'text/plain');
}
