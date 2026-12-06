import { Minus, Plus } from 'lucide-react-native';
import { Pressable, StyleSheet } from 'react-native';

import type { Direction } from '@/domain/familyTree';
import { borderWidth, colors, iconStroke } from '@/theme/theme';

import { MonoText } from '../ui/Typography';

interface ExpandButtonProps {
  direction: Direction;
  /** How many relatives there are in that direction. */
  count: number;
  open: boolean;
  onPress(): void;
}

const ICON_SIZE = 14;
const HIT_SLOP = { top: 8, bottom: 8, left: 8, right: 8 } as const;

/** Small pill on the edge of a card: "+2" shows relatives, "−" hides them again. */
export function ExpandButton({ direction, count, open, onPress }: ExpandButtonProps) {
  const what = direction === 'up' ? 'rodziców' : 'dzieci';
  const label = open ? `Ukryj: ${what}` : `Pokaż: ${what} (${count})`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={HIT_SLOP}
      onPress={onPress}
      style={({ pressed }) => [styles.pill, pressed && styles.pressed]}
    >
      {open ? (
        <Minus size={ICON_SIZE} color={colors.ink} strokeWidth={iconStroke} />
      ) : (
        <>
          <Plus size={ICON_SIZE} color={colors.ink} strokeWidth={iconStroke} />
          <MonoText style={styles.count}>{String(count)}</MonoText>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    height: 28,
    minWidth: 28,
    paddingHorizontal: 6,
    borderRadius: 14,
    borderWidth,
    borderColor: colors.ink,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  pressed: {
    backgroundColor: colors.avatar,
  },
  count: {
    fontSize: 11,
    lineHeight: 14,
    color: colors.ink,
  },
});
