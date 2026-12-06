import { Linking, StyleSheet, Text, type TextProps } from 'react-native';

import { colors } from '@/theme/theme';

import { BodyText } from './Typography';

const URL = /(https?:\/\/[^\s<]+)/g;

interface LinkedTextProps extends TextProps {
  children: string;
}

/** Body text where web addresses open in the browser (notes often keep links to records or videos). */
export function LinkedText({ children, ...rest }: LinkedTextProps) {
  const parts = children.split(URL);
  return (
    <BodyText {...rest}>
      {parts.map((part, index) =>
        // split() with a capture group puts the URLs at odd indexes.
        index % 2 === 1 ? (
          <Text
            key={index}
            style={styles.link}
            accessibilityRole="link"
            onPress={() => Linking.openURL(part).catch(() => undefined)}
          >
            {part}
          </Text>
        ) : (
          part
        ),
      )}
    </BodyText>
  );
}

const styles = StyleSheet.create({
  link: {
    color: colors.accent,
    textDecorationLine: 'underline',
  },
});
