import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

/**
 * Hands a generated file to the user: the system share sheet on a phone
 * (Drive, e-mail, messengers…), a download in the browser.
 */
export async function shareGeneratedFile(fileName: string, content: Uint8Array | string, mimeType: string): Promise<void> {
  if (Platform.OS === 'web') {
    downloadInBrowser(fileName, content, mimeType);
    return;
  }
  const file = new File(Paths.cache, fileName);
  if (file.exists) file.delete();
  file.create();
  await file.write(content);
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Udostępnianie plików nie jest dostępne na tym urządzeniu.');
  }
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: fileName });
}

function downloadInBrowser(fileName: string, content: Uint8Array | string, mimeType: string): void {
  const part: BlobPart = typeof content === 'string' ? content : new Uint8Array(content);
  const url = URL.createObjectURL(new Blob([part], { type: mimeType }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
