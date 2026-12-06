import { Image, StyleSheet, Text, View } from 'react-native';

import type { Person } from '@/domain/models';
import { initials } from '@/domain/names';
import { borderWidth, colors, fonts } from '@/theme/theme';

const WIDTH = 104;
const PHOTO_HEIGHT = 120;
const FRAME = 6;
const FRAME_BOTTOM = 24;

/** Portrait styled like a photo print: white frame, wider bottom, tilted 2°. */
export function PrintPortrait({ person }: { person: Person }) {
  return (
    <View style={styles.print} accessibilityElementsHidden importantForAccessibility="no">
      {person.photoUri ? (
        <Image source={{ uri: person.photoUri }} style={styles.photo} resizeMode="cover" />
      ) : (
        <View style={[styles.photo, styles.placeholder]}>
          <Text style={styles.initials}>{initials(person)}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  print: {
    width: WIDTH,
    padding: FRAME,
    paddingBottom: FRAME_BOTTOM,
    backgroundColor: colors.surface,
    borderWidth,
    borderColor: colors.line,
    transform: [{ rotate: '2deg' }],
  },
  photo: {
    width: WIDTH - FRAME * 2 - borderWidth * 2,
    height: PHOTO_HEIGHT,
    backgroundColor: colors.avatar,
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    fontFamily: fonts.serif,
    fontSize: 36,
    color: colors.inkSecondary,
  },
});
