import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ArchiveRestore, X } from 'lucide-react-native';
import { FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PersonRow } from '@/components/people/PersonRow';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { PaperField } from '@/components/ui/PaperField';
import { BodyText, MonoLabel, SerifText } from '@/components/ui/Typography';
import { lifespan } from '@/domain/personFormat';
import { searchPeople } from '@/domain/search';
import { useFamily } from '@/state/FamilyProvider';
import { colors, fontSize, spacing } from '@/theme/theme';

import { useTreeTransfer } from './useTreeTransfer';

export function PeopleScreen() {
  const family = useFamily();
  const params = useLocalSearchParams<{ search?: string }>();
  const [query, setQuery] = useState('');
  // Big imported trees make the end of the list far away, so the tools open from the header.
  const [showTools, setShowTools] = useState(false);
  const results = useMemo(() => searchPeople(family.graph.people.values(), query), [family.graph, query]);

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <View style={styles.titles}>
            <MonoLabel>Kartoteka · {family.graph.people.size}</MonoLabel>
            <SerifText size={fontSize.familyName} accessibilityRole="header">
              Osoby
            </SerifText>
          </View>
          <IconButton
            icon={showTools ? X : ArchiveRestore}
            label={showTools ? 'Zamknij kopię i wymianę danych' : 'Kopia, import i eksport'}
            onPress={() => setShowTools((open) => !open)}
          />
        </View>
        {showTools && <TreeMaintenance />}
        <PaperField
          label="Szukaj"
          placeholder="imię lub nazwisko"
          value={query}
          onChangeText={setQuery}
          autoFocus={params.search === '1'}
          autoCorrect={false}
          returnKeyType="search"
        />
      </View>
      <FlatList
        data={results}
        keyExtractor={(person) => String(person.id)}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={20}
        renderItem={({ item }) => (
          <PersonRow
            person={item}
            meta={lifespan(item)}
            onPress={() => router.push({ pathname: '/person/[id]', params: { id: String(item.id) } })}
          />
        )}
        ListEmptyComponent={
          <EmptyState label="Brak wyników" title="Nikogo nie znaleziono" message="Sprawdź pisownię albo dopisz nową osobę." />
        }
      />
    </SafeAreaView>
  );
}

/** Import, export and starting over. Replacing actions ask first. */
function TreeMaintenance() {
  const family = useFamily();
  const transfer = useTreeTransfer();
  const [confirm, setConfirm] = useState<'import' | 'reset' | null>(null);

  const reset = async () => {
    setConfirm(null);
    await family.repos.clearAll();
    await family.reload({ resetView: true });
    router.navigate('/');
  };

  return (
    <View style={styles.maintenance}>
      <MonoLabel>Kopia i wymiana danych</MonoLabel>
      <BodyText color={colors.inkSecondary}>
        GEDCOM otworzysz w MyHeritage, Ancestry, FamilySearch czy Gramps. Plik .ftz (lub ten sam .zip) to kopia ze zdjęciami; wczytasz go z powrotem tutaj albo w Quick Family Tree.
      </BodyText>
      <View style={styles.actions}>
        <Button title="Eksportuj .ftz" variant="secondary" onPress={transfer.exportAsFtz} loading={transfer.busy === 'ftz'} />
        <Button title="Eksportuj .zip" variant="secondary" onPress={transfer.exportAsZip} loading={transfer.busy === 'zip'} />
        <Button title="Eksportuj GEDCOM" variant="secondary" onPress={transfer.exportAsGedcom} loading={transfer.busy === 'gedcom'} />
      </View>
      {confirm === null ? (
        <View style={styles.actions}>
          <Button title="Importuj .ftz / .zip / .ged" variant="text" onPress={() => setConfirm('import')} loading={transfer.busy === 'import'} />
          <Button title="Zacznij od nowa" variant="text" onPress={() => setConfirm('reset')} />
        </View>
      ) : (
        <View style={styles.confirm}>
          <BodyText>
            {confirm === 'import'
              ? 'Import zastąpi całe obecne drzewo danymi z pliku. Najpierw warto wyeksportować kopię. Kontynuować?'
              : 'Wszystkie osoby, wydarzenia i załączniki zostaną usunięte. Tej operacji nie można cofnąć.'}
          </BodyText>
          <View style={styles.actions}>
            <Button
              title={confirm === 'import' ? 'Wybierz plik' : 'Usuń drzewo'}
              onPress={() => {
                setConfirm(null);
                if (confirm === 'import') transfer.importFile();
                else reset();
              }}
            />
            <Button title="Anuluj" variant="secondary" onPress={() => setConfirm(null)} />
          </View>
        </View>
      )}
      {transfer.message && (
        <BodyText color={transfer.isError ? colors.accent : colors.inkSecondary}>{transfer.message}</BodyText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
  list: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  titles: {
    flex: 1,
  },
  maintenance: {
    gap: spacing.sm,
    paddingBottom: spacing.md,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  confirm: {
    gap: spacing.md,
  },
});
