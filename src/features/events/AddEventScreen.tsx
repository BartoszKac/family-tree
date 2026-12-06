import { router, useLocalSearchParams } from 'expo-router';
import { X } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { PaperField } from '@/components/ui/PaperField';
import { TopBar } from '@/components/ui/TopBar';
import { BodyText, MonoLabel, SerifText } from '@/components/ui/Typography';
import { parseUserDate } from '@/domain/dates';
import { EVENT_TYPE_LABELS, EVENT_TYPES } from '@/domain/eventLabels';
import type { EventType } from '@/domain/models';
import { fullName } from '@/domain/names';
import { addEvent } from '@/services/familyService';
import { useFamily } from '@/state/FamilyProvider';
import { borderWidth, colors, fonts, fontSize, radius, spacing, touchTarget } from '@/theme/theme';

const close = () => (router.canGoBack() ? router.back() : router.navigate('/'));

export function AddEventScreen() {
  const family = useFamily();
  const { personId } = useLocalSearchParams<{ personId: string }>();
  const person = family.graph.people.get(Number(personId));

  const [type, setType] = useState<EventType>('other');
  const [date, setDate] = useState('');
  const [place, setPlace] = useState('');
  const [description, setDescription] = useState('');
  const [dateError, setDateError] = useState<string>();
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!person) return;
    const parsed = parseUserDate(date);
    if (parsed === null) {
      setDateError('Wpisz rok (2016) albo pełną datę (14.03.1997).');
      return;
    }
    setSaving(true);
    try {
      await addEvent(family.repos, {
        personId: person.id,
        type,
        date: parsed ?? '',
        place: place.trim(),
        description: description.trim() || undefined,
      });
      close();
    } catch (error) {
      setDateError(error instanceof Error ? error.message : 'Nie udało się zapisać.');
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <TopBar title="Nowe wydarzenie" left={<IconButton icon={X} label="Zamknij" onPress={close} />} />
      <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View>
            <SerifText size={fontSize.formTitle} accessibilityRole="header">
              Co się wydarzyło?
            </SerifText>
            {person && <BodyText color={colors.inkSecondary}>W życiu osoby {fullName(person)}</BodyText>}
          </View>
          <View style={styles.field}>
            <MonoLabel>Rodzaj</MonoLabel>
            <View style={styles.chips} accessibilityRole="radiogroup">
              {EVENT_TYPES.map((value) => {
                const selected = value === type;
                return (
                  <Pressable
                    key={value}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    onPress={() => setType(value)}
                    style={[styles.chip, selected && styles.chipSelected]}
                  >
                    <Text style={[styles.chipLabel, selected && styles.chipLabelSelected]}>
                      {EVENT_TYPE_LABELS[value]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <PaperField
            label="Data"
            variant="mono"
            placeholder="rok lub dd.mm.rrrr"
            value={date}
            onChangeText={(text) => {
              setDate(text);
              setDateError(undefined);
            }}
            error={dateError}
          />
          <PaperField label="Miejsce" value={place} onChangeText={setPlace} />
          <PaperField label="Opis (np. Matura)" value={description} onChangeText={setDescription} />
        </ScrollView>
        <View style={styles.footer}>
          <Button title="Dodaj do osi życia" onPress={save} loading={saving} />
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
  },
  field: {
    gap: spacing.sm,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    minHeight: touchTarget,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
    borderWidth,
    borderColor: colors.line,
    borderRadius: radius.button,
    backgroundColor: colors.surface,
  },
  chipSelected: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  chipLabel: {
    fontFamily: fonts.sans,
    fontSize: fontSize.small,
    color: colors.ink,
  },
  chipLabelSelected: {
    color: colors.onInk,
  },
  footer: {
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
});
