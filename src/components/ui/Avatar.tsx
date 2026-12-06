import { Image, StyleSheet, Text, View } from 'react-native';

import type { Person } from '@/domain/models';
import { initials } from '@/domain/names';
import { colors, fonts } from '@/theme/theme';

interface AvatarProps {
  person: Pick<Person, 'firstName' | 'lastName' | 'photoUri'>;
  size: number;
  /** Accent ring marking the selected person. */
  highlighted?: boolean;
  shape?: 'circle' | 'square';
}

const RING = 2;

/** Portrait, or initials on the avatar tone when there is no photo. */
export function Avatar({ person, size, highlighted, shape = 'circle' }: AvatarProps) {
  const borderRadius = shape === 'circle' ? size / 2 : 4;
  const frame = {
    width: size,
    height: size,
    borderRadius,
    borderWidth: highlighted ? RING : 0,
    borderColor: colors.accent,
  };

  return (
    <View style={[styles.frame, frame]} accessibilityElementsHidden importantForAccessibility="no">
      {person.photoUri ? (
        <Image source={{ uri: person.photoUri }} style={styles.fill} resizeMode="cover" />
      ) : (
        <Text style={[styles.initials, { fontSize: Math.round(size * 0.38) }]}>{initials(person)}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    backgroundColor: colors.avatar,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  fill: {
    width: '100%',
    height: '100%',
  },
  initials: {
    fontFamily: fonts.serif,
    color: colors.inkSecondary,
  },
});
