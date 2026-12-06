import { StyleSheet, View, type DimensionValue } from 'react-native';

import { colors, radius } from '@/theme/theme';

interface SkeletonProps {
  width: DimensionValue;
  height: number;
  round?: boolean;
}

/** Flat placeholder block shown while data loads. */
export function Skeleton({ width, height, round }: SkeletonProps) {
  return (
    <View
      style={[styles.block, { width, height, borderRadius: round ? height / 2 : radius.card }]}
      accessibilityElementsHidden
    />
  );
}

const styles = StyleSheet.create({
  block: {
    backgroundColor: colors.avatar,
  },
});
