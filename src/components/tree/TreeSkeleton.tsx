import { StyleSheet, View } from 'react-native';

import { sizes, spacing } from '@/theme/theme';

import { Skeleton } from '../ui/Skeleton';

/** Loading placeholder shaped like the tree: portraits, then two rows of cards. */
export function TreeSkeleton() {
  const card = sizes.treeCard;
  return (
    <View style={styles.container} accessibilityLabel="Wczytywanie drzewa" accessibilityRole="progressbar">
      <View style={styles.headerBlock}>
        <Skeleton width={120} height={12} />
        <Skeleton width={220} height={44} />
        <Skeleton width={200} height={12} />
      </View>
      <View style={styles.row}>
        {[0, 1, 2, 3].map((index) => (
          <Skeleton key={index} width={sizes.grandparentPortrait} height={sizes.grandparentPortrait} round />
        ))}
      </View>
      <View style={styles.row}>
        <Skeleton width={card.width} height={card.height} />
        <Skeleton width={card.width} height={card.height} />
      </View>
      <View style={styles.row}>
        <Skeleton width={card.width} height={card.height} />
        <Skeleton width={card.width} height={card.height} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.lg,
    gap: spacing.xxl,
  },
  headerBlock: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.lg,
  },
});
