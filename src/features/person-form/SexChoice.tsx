import { Pressable, StyleSheet, Text, View } from 'react-native';

import { MonoLabel } from '@/components/ui/Typography';
import type { Sex } from '@/domain/models';
import { borderWidth, colors, fonts, fontSize, radius, spacing, touchTarget } from '@/theme/theme';

const OPTIONS: readonly { value: Sex; label: string }[] = [
  { value: 'female', label: 'Kobieta' },
  { value: 'male', label: 'Mężczyzna' },
  { value: 'other', label: 'Nie podano' },
];

interface SexChoiceProps {
  value: Sex;
  onChange(value: Sex): void;
}

/** Segmented choice. Neutral ink styling, no gender colours. */
export function SexChoice({ value, onChange }: SexChoiceProps) {
  return (
    <View style={styles.field}>
      <MonoLabel>Płeć</MonoLabel>
      <View style={styles.row} accessibilityRole="radiogroup">
        {OPTIONS.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => onChange(option.value)}
              style={[styles.option, selected && styles.selected]}
            >
              <Text style={[styles.label, selected && styles.selectedLabel]}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  option: {
    flex: 1,
    minHeight: touchTarget,
    borderWidth,
    borderColor: colors.line,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  selected: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  label: {
    fontFamily: fonts.sans,
    fontSize: fontSize.small,
    color: colors.ink,
  },
  selectedLabel: {
    color: colors.onInk,
  },
});
