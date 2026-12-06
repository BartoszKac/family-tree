import JSZip from 'jszip';

import { readPickedFile, storeBytes } from '@/data/mediaStorage';
import type { Repositories } from '@/data/repositories';
import { parseGedcom } from '@/domain/gedcom/gedcomParser';
import { facePathFor, FttFormatError, parseFtt } from '@/domain/import/fttParser';
import type { ImportedTree } from '@/domain/import/importedTree';

const TREE_FILE = /(^|\/)node\.ftt$/i;

export interface ImportResult {
  peopleCount: number;
  photoCount: number;
}

export class UnsupportedFileError extends Error {}

/** Imports a ".ftz" / ".zip" (Quick Family Tree) or ".ged" (GEDCOM) file, replacing the current tree. */
export async function importTreeFile(repos: Repositories, fileUri: string, fileName: string): Promise<ImportResult> {
  const bytes = await readPickedFile(fileUri);
  const lowerName = fileName.toLowerCase();
  if (lowerName.endsWith('.ged')) return importGedcom(repos, bytes);
  if (lowerName.endsWith('.ftz') || lowerName.endsWith('.zip')) return importFtz(repos, bytes);
  throw new UnsupportedFileError('Obsługiwane pliki: .ftz lub .zip (Quick Family Tree) i .ged (GEDCOM).');
}

async function importGedcom(repos: Repositories, bytes: Uint8Array): Promise<ImportResult> {
  const tree = parseGedcom(new TextDecoder('utf-8').decode(bytes));
  await replaceTree(repos, tree, new Map());
  return { peopleCount: tree.people.length, photoCount: 0 };
}

async function importFtz(repos: Repositories, bytes: Uint8Array): Promise<ImportResult> {
  const zip = await JSZip.loadAsync(bytes);
  const treeEntry = Object.values(zip.files).find((entry) => TREE_FILE.test(entry.name));
  if (!treeEntry) throw new FttFormatError('W archiwum nie ma pliku drzewa (node.ftt).');

  const tree = parseFtt(await treeEntry.async('string'));
  const rootFolder = treeEntry.name.replace(TREE_FILE, '$1');

  const portraits = new Map<number, string>();
  for (const person of tree.people) {
    const face = zip.file(rootFolder + facePathFor(person.sourceId));
    if (face) portraits.set(person.sourceId, await storeBytes(await face.async('uint8array'), 'jpg'));
  }

  await replaceTree(repos, tree, portraits);
  return { peopleCount: tree.people.length, photoCount: portraits.size };
}

async function replaceTree(repos: Repositories, tree: ImportedTree, portraits: Map<number, string>): Promise<void> {
  await repos.transaction(async () => {
    await repos.clearAll();
    const idMap = new Map<number, number>();
    for (const { sourceId, ...person } of tree.people) {
      const created = await repos.people.create({ ...person, photoUri: portraits.get(sourceId) });
      idMap.set(sourceId, created.id);
    }
    for (const relation of tree.relationships) {
      const personAId = idMap.get(relation.sourceAId);
      const personBId = idMap.get(relation.sourceBId);
      if (personAId && personBId) await repos.relationships.create({ type: relation.type, personAId, personBId, ended: relation.ended });
    }
    for (const { sourceId, ...event } of tree.events ?? []) {
      const personId = idMap.get(sourceId);
      if (personId) await repos.events.create({ ...event, personId });
    }
    const centralId = tree.centralSourceId !== undefined ? idMap.get(tree.centralSourceId) : undefined;
    if (centralId) await repos.settings.setCentralPersonId(centralId);
  });
}
