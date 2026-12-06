import { Pressable, StyleSheet, View } from 'react-native';

import { MonoLabel, SerifText } from '@/components/ui/Typography';
import type { RelativeKind } from '@/domain/models';
import { borderWidth, colors, radius, spacing } from '@/theme/theme';

const TILES: readonly { kind: RelativeKind; title: string; hint: string }[] = [
  { kind: 'parent', title: 'Rodzic', hint: 'ojciec, matka' },
  { kind: 'sibling', title: 'Rodzeństwo', hint: 'brat, siostra' },
  { kind: 'partner', title: 'Partner', hint: 'mąż, żona' },
  { kind: 'child', title: 'Dziecko', hint: 'syn, córka' },
];

interface RelativeKindTilesProps {
  value: RelativeKind;
  onChange(kind: RelativeKind): void;
}

/** 2×2 grid of relation tiles; the chosen tile is filled with ink. */
export function RelativeKindTiles({ value, onChange }: RelativeKindTilesProps) {
  return (
    <View style={styles.grid} accessibilityRole="radiogroup">
      {TILES.map((tile) => {
        const selected = tile.kind === value;
        return (
          <Pressable
            key={tile.kind}
            accessibilityRole="radio"
            accessibilityLabel={`${tile.title}: ${tile.hint}`}
            accessibilityState={{ selected }}
            onPress={() => onChange(tile.kind)}
            style={[styles.tile, selected && styles.selected]}
          >
            <SerifText size={24} color={selected ? colors.onInk : colors.ink}>
              {tile.title}
            </SerifText>
            <MonoLabel color={selected ? colors.inkMuted : colors.inkSecondary}>{tile.hint}</MonoLabel>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  tile: {
    width: '48.5%',
    minHeight: 76,
    justifyContent: 'space-between',
    padding: spacing.md,
    borderWidth,
    borderColor: colors.line,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
  },
  selected: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
});
