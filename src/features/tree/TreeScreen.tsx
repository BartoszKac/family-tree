import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FanChart } from '@/components/tree/FanChart';
import { GenerationList } from '@/components/tree/GenerationList';
import { SelectionPanel } from '@/components/tree/SelectionPanel';
import { TreeCanvas } from '@/components/tree/TreeCanvas';
import { TreeControls } from '@/components/tree/TreeControls';
import { TreeHeader } from '@/components/tree/TreeHeader';
import { TreeSkeleton } from '@/components/tree/TreeSkeleton';
import { ViewTabs, type ViewTab } from '@/components/tree/ViewTabs';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { familyName } from '@/domain/names';
import { computeStats, formatStats } from '@/domain/stats';
import {
  buildFamilyTree,
  canExpandGeneration,
  defaultExpansion,
  expandGeneration,
  toggleExpansion,
  type Direction,
  type Expansion,
} from '@/domain/familyTree';
import type { PersonId } from '@/domain/models';
import { describeRelationship } from '@/domain/relationshipFinder';
import { OnboardingScreen } from '@/features/onboarding/OnboardingScreen';
import { useFamily } from '@/state/FamilyProvider';
import { useRelationToMe } from '@/state/useRelationToMe';

type TreeView = 'tree' | 'fan' | 'list' | 'map';

const VIEWS: readonly ViewTab<TreeView>[] = [
  { key: 'tree', label: 'Drzewo' },
  { key: 'fan', label: 'Wachlarz' },
  { key: 'list', label: 'Lista' },
  { key: 'map', label: 'Mapa' },
];

export function TreeScreen() {
  const family = useFamily();
  const [view, setView] = useState<TreeView>('tree');
  const { graph, kinship, centralId, focusId, selectedId } = family;

  // What is unfolded belongs to one focus person; a new focus starts from the defaults again.
  const [unfolded, setUnfolded] = useState<{ focusId: PersonId; expansion: Expansion; anchorId: PersonId } | null>(null);
  const current = unfolded !== null && unfolded.focusId === focusId ? unfolded : null;
  const expansion = useMemo(
    () => current?.expansion ?? (focusId !== null ? defaultExpansion(kinship, focusId) : null),
    [current, kinship, focusId],
  );
  const layout = useMemo(
    () => (focusId !== null && expansion !== null ? buildFamilyTree(kinship, focusId, expansion) : null),
    [kinship, focusId, expansion],
  );
  const relations = useMemo(() => {
    const from = centralId ?? focusId;
    const labels = new Map<PersonId, string>();
    if (from === null || layout === null) return labels;
    for (const node of layout.nodes) {
      const label = describeRelationship(kinship, from, node.person.id)?.label;
      if (label) labels.set(node.person.id, label);
    }
    return labels;
  }, [kinship, layout, centralId, focusId]);
  const toggle = useCallback(
    (id: PersonId, direction: Direction) => {
      if (focusId === null || expansion === null) return;
      setUnfolded({ focusId, expansion: toggleExpansion(expansion, id, direction), anchorId: id });
    },
    [focusId, expansion],
  );
  const addGeneration = useCallback(
    (direction: Direction) => {
      if (focusId === null || expansion === null || layout === null) return;
      // The focus person stays put on screen while the new row appears.
      setUnfolded({ focusId, expansion: expandGeneration(layout, expansion, direction), anchorId: focusId });
    },
    [focusId, expansion, layout],
  );
  const [fitRequest, setFitRequest] = useState(0);
  const relationToMe = useRelationToMe(selectedId);
  const stats = useMemo(() => formatStats(computeStats(graph, kinship)), [graph, kinship]);

  if (family.status === 'loading') {
    return (
      <SafeAreaView style={styles.screen} edges={['top']}>
        <TreeSkeleton />
      </SafeAreaView>
    );
  }

  if (family.status === 'error') {
    return (
      <SafeAreaView style={styles.screen} edges={['top']}>
        <EmptyState label="Błąd" title="Nie udało się wczytać drzewa" message={family.errorMessage}>
          <Button title="Spróbuj ponownie" onPress={() => family.reload()} />
        </EmptyState>
      </SafeAreaView>
    );
  }

  if (graph.people.size === 0) return <OnboardingScreen />;

  const central = centralId !== null ? graph.people.get(centralId) : undefined;
  const selected = selectedId !== null ? graph.people.get(selectedId) : undefined;

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <TreeHeader
        familyName={familyName(central?.lastName ?? '')}
        stats={stats}
        onSearch={() => router.navigate({ pathname: '/people', params: { search: '1' } })}
      />
      <ViewTabs<TreeView> tabs={VIEWS} active={view} onChange={setView} />
      <View style={styles.content}>
        {view === 'tree' && layout && (
          <TreeCanvas
            layout={layout}
            selectedId={selectedId}
            centralId={centralId}
            relations={relations}
            anchorId={current?.anchorId ?? null}
            fitRequest={fitRequest}
            onSelect={family.select}
            onFocus={family.focus}
            onToggle={toggle}
          />
        )}
        {view === 'tree' && layout && (
          <TreeControls
            canAddAncestors={canExpandGeneration(layout, 'up')}
            canAddDescendants={canExpandGeneration(layout, 'down')}
            onAddAncestors={() => addGeneration('up')}
            onAddDescendants={() => addGeneration('down')}
            onFit={() => setFitRequest((count) => count + 1)}
            onReset={() => setUnfolded(null)}
          />
        )}
        {view === 'fan' && focusId !== null && (
          <FanChart
            kinship={kinship}
            focusId={focusId}
            selectedId={selectedId}
            onSelect={family.select}
            onFocus={family.focus}
          />
        )}
        {view === 'list' && focusId !== null && <GenerationList kinship={kinship} focusId={focusId} />}
        {view === 'map' && (
          <EmptyState
            label="Wkrótce"
            title="Mapa miejsc"
            message="Tu pojawią się miejsca urodzeń i wydarzeń całej rodziny."
          />
        )}
      </View>
      {selected && view !== 'list' && view !== 'map' && (
        <SelectionPanel
          person={selected}
          relation={relationToMe?.label}
          onOpenProfile={() => router.push({ pathname: '/person/[id]', params: { id: String(selected.id) } })}
          onAddRelative={() => router.push({ pathname: '/add-relative', params: { anchorId: String(selected.id) } })}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
});
