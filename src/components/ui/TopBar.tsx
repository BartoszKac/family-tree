import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, sizes, spacing } from '@/theme/theme';

import { MonoLabel } from './Typography';

interface TopBarProps {
  title: string;
  left?: ReactNode;
  right?: ReactNode;
}

/** Top bar: square buttons on the sides, mono label in the middle. */
export function TopBar({ title, left, right }: TopBarProps) {
  return (
    <View style={styles.bar}>
      <View style={styles.side}>{left}</View>
      <MonoLabel color={colors.ink} style={styles.title} accessibilityRole="header">
        {title}
      </MonoLabel>
      <View style={[styles.side, styles.right]}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  side: {
    width: sizes.squareButton,
  },
  right: {
    alignItems: 'flex-end',
  },
  title: {
    flex: 1,
    textAlign: 'center',
  },
});
