import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { colors, fonts, fontSize, spacing } from '@/theme/theme';

import { BodyText, MonoLabel } from './Typography';

interface PaperFieldProps extends Omit<TextInputProps, 'style'> {
  label: string;
  /** "serif" for names, "mono" for dates, "sans" for anything else. */
  variant?: 'serif' | 'mono' | 'sans';
  error?: string;
  hint?: string;
}

/** Form field styled like a paper form: mono label, bare input, bottom rule. */
export function PaperField({ label, variant = 'sans', error, hint, ...inputProps }: PaperFieldProps) {
  return (
    <View style={styles.field}>
      <MonoLabel>{label}</MonoLabel>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={error ?? hint}
        placeholderTextColor={colors.inkSecondary}
        style={[styles.input, styles[variant], error ? styles.inputError : null]}
        {...inputProps}
      />
      {error ? (
        <BodyText color={colors.accent} style={styles.message} accessibilityLiveRegion="polite">
          {error}
        </BodyText>
      ) : hint ? (
        <BodyText color={colors.inkSecondary} style={styles.message}>
          {hint}
        </BodyText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: spacing.xs,
  },
  input: {
    minHeight: 44,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    color: colors.ink,
    paddingVertical: spacing.xs,
    paddingHorizontal: 0,
  },
  inputError: {
    borderBottomColor: colors.accent,
  },
  serif: {
    fontFamily: fonts.serif,
    fontSize: fontSize.input,
  },
  mono: {
    fontFamily: fonts.mono,
    fontSize: fontSize.body,
  },
  sans: {
    fontFamily: fonts.sans,
    fontSize: fontSize.body,
  },
  message: {
    fontSize: fontSize.small,
  },
});
