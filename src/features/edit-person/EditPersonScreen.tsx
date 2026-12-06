import { router, useLocalSearchParams } from 'expo-router';
import { X } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { PaperField } from '@/components/ui/PaperField';
import { TopBar } from '@/components/ui/TopBar';
import { BodyText, SerifText } from '@/components/ui/Typography';
import type { Person } from '@/domain/models';
import { personToDraft } from '@/domain/personDraft';
import { cardNumber } from '@/domain/personFormat';
import { AttachmentPicker } from '@/features/person-form/AttachmentPicker';
import { PersonFields } from '@/features/person-form/PersonFields';
import { usePersonForm } from '@/features/person-form/usePersonForm';
import { updatePerson, type Attachment } from '@/services/familyService';
import { useFamily } from '@/state/FamilyProvider';
import { colors, fontSize, spacing } from '@/theme/theme';

const close = () => (router.canGoBack() ? router.back() : router.navigate('/'));

export function EditPersonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const person = useFamily().graph.people.get(Number(id));

  if (!person) {
    return (
      <SafeAreaView style={styles.screen}>
        <TopBar title="Edycja karty" left={<IconButton icon={X} label="Zamknij" onPress={close} />} />
        <EmptyState label="Brak karty" title="Nie znaleziono osoby" />
      </SafeAreaView>
    );
  }
  return <EditForm person={person} />;
}

function EditForm({ person }: { person: Person }) {
  const family = useFamily();
  const form = usePersonForm(personToDraft(person));
  const [attachment, setAttachment] = useState<Attachment>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  const save = async () => {
    const draft = form.submit();
    if (!draft) return;
    setSaving(true);
    setError(undefined);
    try {
      await updatePerson(family.repos, { ...person, ...draft, photoUri: person.photoUri }, attachment);
      await family.reload();
      close();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Nie udało się zapisać.');
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <TopBar
        title={`Edycja karty · ${cardNumber(person)}`}
        left={<IconButton icon={X} label="Zamknij" onPress={close} />}
      />
      <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <SerifText size={fontSize.formTitle} accessibilityRole="header">
            Popraw dane
          </SerifText>
          <PersonFields form={form} />
          <PaperField
            label="Notatki"
            value={form.draft.notes}
            onChangeText={(text) => form.setField('notes', text)}
            multiline
          />
          <AttachmentPicker value={attachment} onChange={setAttachment} />
        </ScrollView>
        <View style={styles.footer}>
          {error && <BodyText color={colors.accent}>{error}</BodyText>}
          <Button title="Zapisz zmiany" onPress={save} loading={saving} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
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
  footer: {
    padding: spacing.lg,
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    backgroundColor: colors.background,
  },
});
