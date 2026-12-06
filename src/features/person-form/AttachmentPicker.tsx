import * as ImagePicker from 'expo-image-picker';
import { Camera, FileText, ImagePlus, Images, X } from 'lucide-react-native';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { BodyText, MonoLabel } from '@/components/ui/Typography';
import { storePickedFile } from '@/data/mediaStorage';
import type { MediaKind } from '@/domain/models';
import type { Attachment } from '@/services/familyService';
import { borderWidth, colors, radius, spacing, touchTarget } from '@/theme/theme';

interface AttachmentPickerProps {
  value?: Attachment;
  onChange(value: Attachment | undefined): void;
}

type Source = 'camera' | 'library';

const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8 };

async function pickImage(source: Source): Promise<string | null> {
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) throw new Error('Brak zgody na użycie aparatu. Zmień to w ustawieniach telefonu.');
    const result = await ImagePicker.launchCameraAsync(PICKER_OPTIONS);
    return result.canceled ? null : result.assets[0].uri;
  }
  const result = await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS);
  return result.canceled ? null : result.assets[0].uri;
}

/** "Attach a photo or document scan": camera or gallery, as a portrait or a document. */
export function AttachmentPicker({ value, onChange }: AttachmentPickerProps) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<MediaKind>('photo');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const choose = async (source: Source) => {
    setError(undefined);
    setBusy(true);
    try {
      const uri = await pickImage(source);
      if (uri) {
        onChange({ uri: await storePickedFile(uri), kind });
        setOpen(false);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Nie udało się dołączyć pliku.');
    } finally {
      setBusy(false);
    }
  };

  if (value) {
    return (
      <View style={styles.preview}>
        <Image source={{ uri: value.uri }} style={styles.thumbnail} />
        <View style={styles.previewText}>
          <MonoLabel>{value.kind === 'photo' ? 'Portret' : 'Dokument'}</MonoLabel>
          <BodyText>Plik dołączony</BodyText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Usuń załącznik"
          onPress={() => onChange(undefined)}
          style={styles.remove}
        >
          <Icon icon={X} />
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Button
        title="Dołącz zdjęcie lub skan dokumentu"
        icon={ImagePlus}
        variant="secondary"
        onPress={() => setOpen((current) => !current)}
        loading={busy}
      />
      {open && (
        <View style={styles.options}>
          <View style={styles.row}>
            <Button
              title="Portret"
              variant={kind === 'photo' ? 'primary' : 'secondary'}
              onPress={() => setKind('photo')}
              style={styles.flex}
            />
            <Button
              title="Dokument"
              icon={FileText}
              variant={kind === 'document' ? 'primary' : 'secondary'}
              onPress={() => setKind('document')}
              style={styles.flex}
            />
          </View>
          <View style={styles.row}>
            <Button title="Aparat" icon={Camera} variant="secondary" onPress={() => choose('camera')} style={styles.flex} />
            <Button title="Galeria" icon={Images} variant="secondary" onPress={() => choose('library')} style={styles.flex} />
          </View>
        </View>
      )}
      {error && <BodyText color={colors.accent}>{error}</BodyText>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  options: {
    gap: spacing.sm,
    padding: spacing.md,
    borderWidth,
    borderColor: colors.line,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
  },
  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.sm,
    borderWidth,
    borderColor: colors.line,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
  },
  thumbnail: {
    width: 48,
    height: 60,
    borderRadius: 2,
    backgroundColor: colors.avatar,
  },
  previewText: {
    flex: 1,
  },
  remove: {
    width: touchTarget,
    height: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
