import { Children, type ReactNode } from 'react';
import { StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';

import { colors, fonts, fontSize, label } from '@/theme/theme';

interface TypographyProps extends TextProps {
  color?: string;
}

/** Mono label: uppercase, 11px, letter spacing 0.12em. Used for captions and dates. */
export function MonoLabel({ style, color = colors.inkSecondary, children, ...rest }: TypographyProps) {
  return (
    <Text style={[styles.label, { color }, style]} {...rest}>
      {uppercase(children)}
    </Text>
  );
}

/** Upper-cases plain text, including text built from several parts ("Osoby · {count}"). */
function uppercase(children: ReactNode): ReactNode {
  const parts = Children.toArray(children);
  const isPlain = parts.every((part) => typeof part === 'string' || typeof part === 'number');
  return isPlain ? parts.join('').toUpperCase() : children;
}

/** Mono text in normal case, e.g. a date typed by the user. */
export function MonoText({ style, color = colors.inkSecondary, ...rest }: TypographyProps) {
  return <Text style={[styles.mono, { color }, style]} {...rest} />;
}

interface SerifProps extends TypographyProps {
  size: number;
  italic?: boolean;
}

/** Instrument Serif: names, surnames and headings. */
export function SerifText({ style, size, italic = false, color = colors.ink, ...rest }: SerifProps) {
  const sized: TextStyle = { fontSize: size, lineHeight: Math.round(size * 1.08) };
  return <Text style={[styles.serif, italic && styles.serifItalic, sized, { color }, style]} {...rest} />;
}

/** Schibsted Grotesk: all remaining text. */
export function BodyText({ style, color = colors.ink, ...rest }: TypographyProps) {
  return <Text style={[styles.body, { color }, style]} {...rest} />;
}

const styles = StyleSheet.create({
  label: {
    fontFamily: fonts.mono,
    fontSize: label.fontSize,
    letterSpacing: label.letterSpacing,
    lineHeight: 16,
  },
  mono: {
    fontFamily: fonts.mono,
    fontSize: fontSize.small,
    lineHeight: 18,
  },
  serif: {
    fontFamily: fonts.serif,
  },
  serifItalic: {
    fontFamily: fonts.serifItalic,
  },
  body: {
    fontFamily: fonts.sans,
    fontSize: fontSize.body,
    lineHeight: 21,
  },
});
