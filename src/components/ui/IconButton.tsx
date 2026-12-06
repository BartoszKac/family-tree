import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet } from 'react-native';

import { borderWidth, colors, radius, sizes } from '@/theme/theme';

import { Icon } from './Icon';

interface IconButtonProps {
  icon: LucideIcon;
  label: string;
  onPress(): void;
}

/** Square, outlined button with a single icon (back, edit, search, close). */
export function IconButton({ icon, label, onPress }: IconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Icon icon={icon} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: sizes.squareButton,
    height: sizes.squareButton,
    borderWidth,
    borderColor: colors.ink,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  pressed: {
    backgroundColor: colors.avatar,
  },
});
