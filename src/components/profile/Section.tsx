import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/theme/theme';

import { MonoLabel } from '../ui/Typography';

interface SectionProps {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}

/** Profile section: mono heading with an optional action on the right. */
export function Section({ title, action, children }: SectionProps) {
  return (
    <View style={styles.section}>
      <View style={styles.heading}>
        <MonoLabel color={colors.ink} accessibilityRole="header">
          {title}
        </MonoLabel>
        {action}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.xs,
  },
  heading: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.ink,
  },
});
