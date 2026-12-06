import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

/**
 * Keeps user files (portraits, document scans) inside the app's own storage,
 * so they survive even if the original photo is removed from the gallery.
 */

const MEDIA_FOLDER = 'media';

function mediaDirectory(): Directory {
  const directory = new Directory(Paths.document, MEDIA_FOLDER);
  if (!directory.exists) directory.create({ intermediates: true, idempotent: true });
  return directory;
}

function uniqueName(extension: string): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
}

function extensionOf(uri: string): string {
  const match = /\.([a-z0-9]{2,5})(?:\?|$)/i.exec(uri);
  return match ? match[1].toLowerCase() : 'jpg';
}

/** Copies a picked file into app storage and returns its new uri. */
export async function storePickedFile(sourceUri: string): Promise<string> {
  if (Platform.OS === 'web') return sourceUri; // browser keeps blob/data uris
  const target = new File(mediaDirectory(), uniqueName(extensionOf(sourceUri)));
  await new File(sourceUri).copy(target);
  return target.uri;
}

/** Writes raw bytes (e.g. a portrait unpacked from an archive). */
export async function storeBytes(bytes: Uint8Array, extension: string): Promise<string> {
  if (Platform.OS === 'web') {
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return `data:image/${extension === 'png' ? 'png' : 'jpeg'};base64,${btoa(binary)}`;
  }
  const target = new File(mediaDirectory(), uniqueName(extension));
  target.create();
  await target.write(bytes);
  return target.uri;
}

/** Reads a file picked by the user, on any platform. */
export async function readPickedFile(uri: string): Promise<Uint8Array> {
  if (Platform.OS === 'web') {
    const response = await fetch(uri);
    return new Uint8Array(await response.arrayBuffer());
  }
  return new File(uri).bytes();
}
