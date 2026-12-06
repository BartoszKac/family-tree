import { ChevronsDown, ChevronsUp, Maximize, RotateCcw, type LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { borderWidth, colors, iconStroke, radius, sizes, spacing } from '@/theme/theme';

interface TreeControlsProps {
  canAddAncestors: boolean;
  canAddDescendants: boolean;
  onAddAncestors(): void;
  onAddDescendants(): void;
  onFit(): void;
  onReset(): void;
}

/** Floating buttons that open a whole generation at once, or go back to the starting view. */
export function TreeControls({
  canAddAncestors,
  canAddDescendants,
  onAddAncestors,
  onAddDescendants,
  onFit,
  onReset,
}: TreeControlsProps) {
  return (
    <View style={styles.group} pointerEvents="box-none">
      <ControlButton icon={ChevronsUp} label="Pokaż kolejne pokolenie przodków" enabled={canAddAncestors} onPress={onAddAncestors} />
      <ControlButton icon={ChevronsDown} label="Pokaż kolejne pokolenie potomków" enabled={canAddDescendants} onPress={onAddDescendants} />
      <ControlButton icon={Maximize} label="Dopasuj całe drzewo do ekranu" enabled onPress={onFit} />
      <ControlButton icon={RotateCcw} label="Wróć do widoku początkowego" enabled onPress={onReset} />
    </View>
  );
}

interface ControlButtonProps {
  icon: LucideIcon;
  label: string;
  enabled: boolean;
  onPress(): void;
}

function ControlButton({ icon: IconComponent, label, enabled, onPress }: ControlButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !enabled }}
      disabled={!enabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, !enabled && styles.disabled, pressed && styles.pressed]}
    >
      <IconComponent size={22} color={colors.ink} strokeWidth={iconStroke} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  group: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.md,
    gap: spacing.sm,
  },
  button: {
    width: sizes.squareButton,
    height: sizes.squareButton,
    borderWidth,
    borderColor: colors.ink,
    borderRadius: radius.button,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    backgroundColor: colors.avatar,
  },
  disabled: {
    opacity: 0.35,
  },
});
