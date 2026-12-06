import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { BodyText, MonoLabel, SerifText } from '@/components/ui/Typography';
import { seedSampleFamily } from '@/data/seed';
import { useTreeTransfer } from '@/features/people/useTreeTransfer';
import { useFamily } from '@/state/FamilyProvider';
import { colors, fontSize, spacing } from '@/theme/theme';

import { StartScreen } from './StartScreen';

/** First run with an empty tree: import an existing tree, start from scratch, or look at a sample. */
export function OnboardingScreen() {
  const family = useFamily();
  const transfer = useTreeTransfer();
  const [starting, setStarting] = useState(false);
  const [sampleBusy, setSampleBusy] = useState(false);

  if (starting) return <StartScreen onBack={() => setStarting(false)} />;

  const loadSample = async () => {
    setSampleBusy(true);
    await seedSampleFamily(family.repos);
    await family.reload({ resetView: true });
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <MonoLabel>Korzenie · rodzinne archiwum</MonoLabel>
        <SerifText size={fontSize.formTitle} accessibilityRole="header">
          Masz już drzewo genealogiczne?
        </SerifText>
        <BodyText color={colors.inkSecondary}>
          Wczytaj plik .ftz lub .zip z Quick Family Tree (albo .ged z innego programu). Zdjęcia, rozwody i dopiski
          przejdą razem z osobami. Możesz też zacząć od zera.
        </BodyText>

        <View style={styles.actions}>
          <Button title="Importuj drzewo z pliku" onPress={transfer.importFile} loading={transfer.busy === 'import'} />
          <Button title="Nie, zaczynam od siebie" variant="secondary" onPress={() => setStarting(true)} />
          <Button title="Zobacz przykładową rodzinę" variant="text" onPress={loadSample} loading={sampleBusy} />
        </View>

        {transfer.message && (
          <BodyText color={transfer.isError ? colors.accent : colors.inkSecondary}>{transfer.message}</BodyText>
        )}
      </ScrollView>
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
  actions: {
    gap: spacing.sm,
    paddingTop: spacing.md,
  },
});
