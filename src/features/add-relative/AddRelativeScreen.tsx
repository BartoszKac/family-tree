import { router, useLocalSearchParams } from 'expo-router';
import { X } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { TopBar } from '@/components/ui/TopBar';
import { BodyText, SerifText } from '@/components/ui/Typography';
import { Kinship } from '@/domain/kinship';
import type { FamilyGraph, PersonId, RelativeKind } from '@/domain/models';
import { fullName } from '@/domain/names';
import { validateRelativeKind } from '@/domain/relativePlan';
import { buildFamilyTree, defaultExpansion } from '@/domain/familyTree';
import { AttachmentPicker } from '@/features/person-form/AttachmentPicker';
import { PersonFields } from '@/features/person-form/PersonFields';
import { usePersonForm } from '@/features/person-form/usePersonForm';
import { addRelative, type Attachment } from '@/services/familyService';
import { useFamily } from '@/state/FamilyProvider';
import { colors, fontSize, spacing } from '@/theme/theme';

import { RelativeKindTiles } from './RelativeKindTiles';

const RELATIVE_KINDS: readonly RelativeKind[] = ['parent', 'sibling', 'partner', 'child'];

const close = () => (router.canGoBack() ? router.back() : router.navigate('/'));

export function AddRelativeScreen() {
  const family = useFamily();
  const params = useLocalSearchParams<{ anchorId?: string }>();
  const anchorId = params.anchorId ? Number(params.anchorId) : (family.selectedId ?? family.centralId);
  const anchor = anchorId !== null ? family.graph.people.get(anchorId) : undefined;

  return (
    <SafeAreaView style={styles.screen}>
      <TopBar title="Nowa karta · krok 1/2" left={<IconButton icon={X} label="Zamknij" onPress={close} />} />
      {anchor ? (
        <RelativeForm anchorId={anchor.id} anchorName={fullName(anchor)} />
      ) : (
        <EmptyState
          label="Puste drzewo"
          title="Zacznij od siebie"
          message="Najpierw utwórz swoją kartę na ekranie drzewa, potem dopiszesz krewnych."
        >
          <Button title="Przejdź do drzewa" onPress={() => router.navigate('/')} />
        </EmptyState>
      )}
    </SafeAreaView>
  );
}

function RelativeForm({ anchorId, anchorName }: { anchorId: PersonId; anchorName: string }) {
  const family = useFamily();
  const form = usePersonForm();
  const [kind, setKind] = useState<RelativeKind>(
    () => RELATIVE_KINDS.find((candidate) => validateRelativeKind(family.kinship, anchorId, candidate) === null) ?? 'parent',
  );
  const [attachment, setAttachment] = useState<Attachment>();
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string>();
  const kindError = validateRelativeKind(family.kinship, anchorId, kind);

  const save = async () => {
    const draft = form.submit();
    if (!draft || kindError) return;
    setSaving(true);
    setSaveError(undefined);
    try {
      const created = await addRelative(family.repos, family.graph, anchorId, kind, draft, attachment);
      const graph = await family.reload();
      showInTree(created.id, graph);
      close();
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Nie udało się zapisać.');
      setSaving(false);
    }
  };

  /** Selects the new person, re-centring the tree if they would be off-screen. */
  const showInTree = (newId: PersonId, graph: FamilyGraph | null) => {
    const focusId = family.focusId;
    const kinship = graph ? new Kinship(graph) : null;
    const layout = kinship && focusId !== null ? buildFamilyTree(kinship, focusId, defaultExpansion(kinship, focusId)) : null;
    const visible = layout?.nodes.some((node) => node.person.id === newId) ?? false;
    if (visible) family.select(newId);
    else family.focus(newId);
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.heading}>
          <SerifText size={fontSize.formTitle} accessibilityRole="header">
            Kogo dopisujemy?
          </SerifText>
          <BodyText color={colors.inkSecondary}>Krewny osoby {anchorName}</BodyText>
        </View>
        <RelativeKindTiles value={kind} onChange={setKind} />
        {kindError && <BodyText color={colors.accent}>{kindError}</BodyText>}
        <PersonFields form={form} />
        <AttachmentPicker value={attachment} onChange={setAttachment} />
      </ScrollView>
      <View style={styles.footer}>
        {saveError && <BodyText color={colors.accent}>{saveError}</BodyText>}
        <Button title="Dopisz do drzewa" onPress={save} loading={saving} disabled={kindError !== null} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  heading: {
    gap: spacing.xs,
  },
  footer: {
    padding: spacing.lg,
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    backgroundColor: colors.background,
  },
});
