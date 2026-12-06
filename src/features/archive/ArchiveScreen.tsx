import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Image, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ViewTabs, type ViewTab } from '@/components/tree/ViewTabs';
import { EmptyState } from '@/components/ui/EmptyState';
import { MonoLabel, SerifText } from '@/components/ui/Typography';
import type { Media, PersonId } from '@/domain/models';
import { fullName } from '@/domain/names';
import { useFamily } from '@/state/FamilyProvider';
import { borderWidth, colors, fontSize, radius, spacing } from '@/theme/theme';

type Filter = 'portraits' | 'files';

const FILTERS: readonly ViewTab<Filter>[] = [
  { key: 'portraits', label: 'Portrety' },
  { key: 'files', label: 'Zdjęcia i dokumenty' },
];

interface Tile {
  key: string;
  uri: string;
  personId: PersonId;
  caption: string;
}

const COLUMNS = 3;

/** Every portrait, photo and document scan in the tree. */
export function ArchiveScreen() {
  const family = useFamily();
  const [filter, setFilter] = useState<Filter>('portraits');
  const [media, setMedia] = useState<Media[]>([]);

  useFocusEffect(
    useCallback(() => {
      family.repos.media.getAll().then(setMedia).catch(() => setMedia([]));
    }, [family.repos]),
  );

  const tiles = useMemo<Tile[]>(() => {
    if (filter === 'portraits') {
      return [...family.graph.people.values()]
        .filter((person) => person.photoUri)
        .map((person) => ({ key: `p${person.id}`, uri: person.photoUri!, personId: person.id, caption: fullName(person) }));
    }
    return media.map((item) => {
      const owner = family.graph.people.get(item.personId);
      return {
        key: `m${item.id}`,
        uri: item.uri,
        personId: item.personId,
        caption: item.caption ?? (owner ? fullName(owner) : item.kind === 'photo' ? 'Zdjęcie' : 'Dokument'),
      };
    });
  }, [filter, family.graph, media]);

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <MonoLabel>Archiwum rodzinne · {tiles.length}</MonoLabel>
        <SerifText size={fontSize.familyName} accessibilityRole="header">
          Archiwum
        </SerifText>
      </View>
      <ViewTabs<Filter> tabs={FILTERS} active={filter} onChange={setFilter} />
      <FlatList
        data={tiles}
        key={filter}
        numColumns={COLUMNS}
        keyExtractor={(tile) => tile.key}
        contentContainerStyle={styles.grid}
        columnWrapperStyle={styles.gridRow}
        initialNumToRender={18}
        ListEmptyComponent={
          <EmptyState
            label="Pusto"
            title={filter === 'portraits' ? 'Brak portretów' : 'Brak plików'}
            message="Dołącz zdjęcie lub skan przy dodawaniu albo edycji osoby."
          />
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={item.caption}
            onPress={() => router.push({ pathname: '/person/[id]', params: { id: String(item.personId) } })}
            style={styles.cell}
          >
            <View style={styles.frame}>
              <Image source={{ uri: item.uri }} style={styles.image} resizeMode="cover" />
            </View>
            <MonoLabel numberOfLines={1}>{item.caption}</MonoLabel>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  grid: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  gridRow: {
    gap: spacing.sm,
  },
  cell: {
    flex: 1 / COLUMNS,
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
