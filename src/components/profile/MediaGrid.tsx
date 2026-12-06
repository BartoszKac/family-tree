import { Image, StyleSheet, View } from 'react-native';

import type { Media } from '@/domain/models';
import { borderWidth, colors, radius, spacing } from '@/theme/theme';

import { MonoLabel } from '../ui/Typography';

const COLUMNS = 3;

function caption(media: Media): string {
  return media.caption ?? (media.year ? String(media.year) : media.kind === 'photo' ? 'Zdjęcie' : 'Dokument');
}

/** Three-column grid of 4:5 thumbnails with mono captions. */
export function MediaGrid({ media }: { media: Media[] }) {
  return (
    <View style={styles.grid}>
      {media.map((item) => (
        <View key={item.id} style={styles.cell} accessible accessibilityLabel={caption(item)}>
          <View style={styles.frame}>
            <Image source={{ uri: item.uri }} style={styles.image} resizeMode="cover" />
          </View>
          <MonoLabel numberOfLines={1}>{caption(item)}</MonoLabel>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    paddingTop: spacing.sm,
  },
  cell: {
    width: `${(100 - COLUMNS * 3) / COLUMNS}%`,
    gap: spacing.xs,
  },
  frame: {
    aspectRatio: 4 / 5,
    borderWidth,
    borderColor: colors.line,
    borderRadius: radius.card,
    overflow: 'hidden',
    backgroundColor: colors.avatar,
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
