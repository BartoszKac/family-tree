import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, fontSize, spacing } from '@/theme/theme';

import { BodyText, MonoLabel, SerifText } from './Typography';

interface EmptyStateProps {
  label: string;
  title: string;
  message?: string;
  children?: ReactNode;
}

/** Centered message for "coming soon", empty lists and errors. */
export function EmptyState({ label, title, message, children }: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <MonoLabel>{label}</MonoLabel>
      <SerifText size={fontSize.formTitle - 8} style={styles.title}>
        {title}
      </SerifText>
      {message && (
        <BodyText color={colors.inkSecondary} style={styles.message}>
          {message}
        </BodyText>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xxl,
    gap: spacing.md,
  },
  title: {
    textAlign: 'center',
  },
  message: {
    textAlign: 'center',
  },
});
