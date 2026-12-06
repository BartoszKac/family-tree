import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { BodyText, MonoLabel, SerifText } from '@/components/ui/Typography';
import { AttachmentPicker } from '@/features/person-form/AttachmentPicker';
import { PersonFields } from '@/features/person-form/PersonFields';
import { usePersonForm } from '@/features/person-form/usePersonForm';
import { createCentralPerson, type Attachment } from '@/services/familyService';
import { useFamily } from '@/state/FamilyProvider';
import { colors, fontSize, spacing } from '@/theme/theme';

/** The user starts a new tree by describing themself. */
export function StartScreen({ onBack }: { onBack(): void }) {
  const family = useFamily();
  const form = usePersonForm();
  const [attachment, setAttachment] = useState<Attachment>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  const save = async () => {
    const person = form.submit();
    if (!person) return;
    setSaving(true);
    setError(undefined);
    try {
      const created = await createCentralPerson(family.repos, person, attachment);
      await family.reload();
      family.focus(created.id);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Nie udało się zapisać.');
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <MonoLabel>Nowe drzewo · karta 001</MonoLabel>
          <SerifText size={fontSize.formTitle} accessibilityRole="header">
            Zacznij od siebie
          </SerifText>
          <BodyText color={colors.inkSecondary}>
            Twoja karta będzie środkiem drzewa. Potem dopiszesz rodziców, rodzeństwo i kolejne pokolenia.
          </BodyText>
          <PersonFields form={form} />
          <AttachmentPicker value={attachment} onChange={setAttachment} />
        </ScrollView>
        <View style={styles.footer}>
          {error && <BodyText color={colors.accent}>{error}</BodyText>}
          <Button title="Dopisz do drzewa" onPress={save} loading={saving} />
          <Button title="Wróć" variant="text" onPress={onBack} />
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
    gap: spacing.lg,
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
