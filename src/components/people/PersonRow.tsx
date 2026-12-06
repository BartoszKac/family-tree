import { ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import type { Person } from '@/domain/models';
import { fullName } from '@/domain/names';
import { colors, sizes, spacing, touchTarget } from '@/theme/theme';

import { Avatar } from '../ui/Avatar';
import { Icon } from '../ui/Icon';
import { MonoLabel, MonoText, SerifText } from '../ui/Typography';

interface PersonRowProps {
  person: Person;
  /** Mono caption on the left, e.g. "OJCIEC". */
  relation?: string;
  meta: string;
  onPress(): void;
}

/** Register-style row: relation, small portrait, serif name, year, arrow. */
export function PersonRow({ person, relation, meta, onPress }: PersonRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[relation, fullName(person), meta].filter(Boolean).join(', ')}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {relation !== undefined && (
        <MonoLabel style={styles.relation} numberOfLines={1}>
          {relation}
        </MonoLabel>
      )}
      <Avatar person={person} size={sizes.relativePortrait} />
      <View style={styles.text}>
        <SerifText size={21} numberOfLines={1}>
          {fullName(person)}
        </SerifText>
      </View>
      <MonoText style={styles.meta}>{meta}</MonoText>
      <Icon icon={ChevronRight} color={colors.inkSecondary} size={18} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: touchTarget + spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  pressed: {
    backgroundColor: colors.avatar,
  },
  relation: {
    width: 72,
  },
  text: {
    flex: 1,
  },
  meta: {
    fontSize: 12,
  },
});
