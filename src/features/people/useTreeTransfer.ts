import * as DocumentPicker from 'expo-document-picker';
import { useState } from 'react';

import { PEOPLE, plural } from '@/domain/plural';
import { exportFtz, exportGedcom } from '@/services/exportService';
import { importTreeFile } from '@/services/importService';
import { useFamily } from '@/state/FamilyProvider';

type Job = 'import' | 'ftz' | 'zip' | 'gedcom';

/** Import (.ftz, .zip, .ged) and export (.ftz, .zip, .ged) of the whole tree, with status messages. */
export function useTreeTransfer() {
  const family = useFamily();
  const [busy, setBusy] = useState<Job | null>(null);
  const [message, setMessage] = useState<string>();
  const [isError, setIsError] = useState(false);

  const run = async (job: Job, work: () => Promise<string | undefined>) => {
    setBusy(job);
    setMessage(undefined);
    try {
      const done = await work();
      setIsError(false);
      setMessage(done);
    } catch (error) {
      setIsError(true);
      setMessage(error instanceof Error ? error.message : 'Operacja nie powiodła się.');
    } finally {
      setBusy(null);
    }
  };

  const importFile = () =>
    run('import', async () => {
      const picked = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
      if (picked.canceled) return undefined;
      const { uri, name } = picked.assets[0];
      const result = await importTreeFile(family.repos, uri, name);
      await family.reload({ resetView: true });
      const photos = result.photoCount > 0 ? ` i ${result.photoCount} zdjęć` : '';
      return `Zaimportowano ${result.peopleCount} ${plural(result.peopleCount, PEOPLE)}${photos}.`;
    });

  const exportAsFtz = () =>
    run('ftz', async () => {
      await exportFtz(family.graph, family.centralId);
      return 'Kopia .ftz gotowa.';
    });

  const exportAsZip = () =>
    run('zip', async () => {
      await exportFtz(family.graph, family.centralId, 'zip');
      return 'Archiwum .zip gotowe.';
    });

  const exportAsGedcom = () =>
    run('gedcom', async () => {
      await exportGedcom(family.repos, family.graph, family.centralId);
      return 'Plik GEDCOM gotowy.';
    });

  return { importFile, exportAsFtz, exportAsZip, exportAsGedcom, busy, message, isError };
}
