import { StyleSheet, View } from 'react-native';

import type { Person } from '@/domain/models';
import { cardSubtitle } from '@/domain/personFormat';
import { shortName } from '@/domain/names';
import { borderWidth, colors, radius, sizes, spacing } from '@/theme/theme';

import { Avatar } from '../ui/Avatar';
import { MonoText, SerifText } from '../ui/Typography';

interface PersonCardProps {
  person: Person;
  relation?: string;
  selected: boolean;
}

/** 170×68 tree card: portrait, serif name, mono dates with relation. */
export function PersonCard({ person, relation, selected }: PersonCardProps) {
  return (
    <View style={[styles.card, selected && styles.selected]}>
      <Avatar person={person} size={sizes.treeCardPortrait} highlighted={selected} />
      <View style={styles.text}>
        <SerifText size={20} numberOfLines={1} color={selected ? colors.onInk : colors.ink}>
          {shortName(person)}
        </SerifText>
        <MonoText numberOfLines={1} style={styles.meta} color={selected ? colors.inkMuted : colors.inkSecondary}>
          {cardSubtitle(person, relation)}
        </MonoText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: sizes.treeCard.width,
    height: sizes.treeCard.height,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm - 2,
    paddingHorizontal: spacing.sm - 2,
    backgroundColor: colors.surface,
    borderWidth,
    borderColor: colors.line,
    borderRadius: radius.card,
  },
  selected: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  meta: {
    fontSize: 10,
    lineHeight: 14,
  },
});
