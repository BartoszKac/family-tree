import { StyleSheet, View } from 'react-native';

import type { Person } from '@/domain/models';
import { fullName } from '@/domain/names';
import { birthLine } from '@/domain/personFormat';
import { borderWidth, colors, fontSize, sizes, spacing } from '@/theme/theme';

import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { MonoLabel, SerifText } from '../ui/Typography';

interface SelectionPanelProps {
  person: Person;
  /** Relation to the central person, e.g. "stryj". */
  relation?: string;
  onOpenProfile(): void;
  onAddRelative(): void;
}

/** White panel under the tree describing the selected person. */
export function SelectionPanel({ person, relation, onOpenProfile, onAddRelative }: SelectionPanelProps) {
  return (
    <View style={styles.panel} accessibilityLabel={`Zaznaczona osoba: ${fullName(person)}`}>
      <View style={styles.identity}>
        <Avatar person={person} size={sizes.panelPortrait} />
        <View style={styles.text}>
          <SerifText size={fontSize.panelName} numberOfLines={1}>
            {fullName(person)}
          </SerifText>
          <MonoLabel numberOfLines={1}>{[relation, birthLine(person)].filter(Boolean).join(' · ')}</MonoLabel>
          {person.shortNote && (
            <SerifText size={17} italic numberOfLines={1} color={colors.inkSecondary}>
              {person.shortNote}
            </SerifText>
          )}
        </View>
      </View>
      <View style={styles.actions}>
        <Button title="Otwórz profil" onPress={onOpenProfile} style={styles.action} />
        <Button title="Dodaj krewnego" variant="secondary" onPress={onAddRelative} style={styles.action} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: colors.surface,
    borderTopWidth: borderWidth,
    borderTopColor: colors.line,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  text: {
    flex: 1,
    gap: spacing.xxs,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  action: {
    flex: 1,
  },
});
