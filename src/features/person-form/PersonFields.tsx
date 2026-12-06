import { StyleSheet, View } from 'react-native';

import { PaperField } from '@/components/ui/PaperField';
import { Toggle } from '@/components/ui/Toggle';
import { spacing } from '@/theme/theme';

import { SexChoice } from './SexChoice';
import type { PersonForm } from './usePersonForm';

interface PersonFieldsProps {
  form: PersonForm;
}

const DATE_PLACEHOLDER = 'rok lub dd.mm.rrrr';

/** Paper-form fields shared by onboarding, adding and editing a person. */
export function PersonFields({ form }: PersonFieldsProps) {
  const { draft, errors, setField } = form;
  return (
    <View style={styles.fields}>
      <PaperField
        label="Imię"
        variant="serif"
        value={draft.firstName}
        onChangeText={(text) => setField('firstName', text)}
        error={errors.firstName}
        autoCapitalize="words"
        returnKeyType="next"
      />
      <PaperField
        label="Nazwisko"
        variant="serif"
        value={draft.lastName}
        onChangeText={(text) => setField('lastName', text)}
        autoCapitalize="words"
      />
      <PaperField
        label="Nazwisko rodowe"
        variant="serif"
        value={draft.maidenName}
        onChangeText={(text) => setField('maidenName', text)}
        autoCapitalize="words"
      />
      <PaperField
        label="Dopisek"
        placeholder="np. Babcia Dominika, fryzjer"
        value={draft.shortNote}
        onChangeText={(text) => setField('shortNote', text)}
      />
      <SexChoice value={draft.sex} onChange={(sex) => setField('sex', sex)} />
      <PaperField
        label="Data urodzenia"
        variant="mono"
        placeholder={DATE_PLACEHOLDER}
        value={draft.birthDate}
        onChangeText={(text) => setField('birthDate', text)}
        error={errors.birthDate}
        keyboardType="numbers-and-punctuation"
      />
      <PaperField
        label="Miejsce"
        value={draft.birthPlace}
        onChangeText={(text) => setField('birthPlace', text)}
        autoCapitalize="words"
      />
      <Toggle label="Osoba żyje" value={draft.isLiving} onChange={(value) => setField('isLiving', value)} />
      {!draft.isLiving && (
        <PaperField
          label="Data śmierci"
          variant="mono"
          placeholder={DATE_PLACEHOLDER}
          value={draft.deathDate}
          onChangeText={(text) => setField('deathDate', text)}
          error={errors.deathDate}
          keyboardType="numbers-and-punctuation"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fields: {
    gap: spacing.xl,
  },
});
