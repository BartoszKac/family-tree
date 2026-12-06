import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/ui/EmptyState';
import { BodyText, MonoLabel, MonoText, SerifText } from '@/components/ui/Typography';
import { buildChronicle, upcomingAnniversaries, type Anniversary, type ChronicleEntry } from '@/domain/chronicle';
import { formatDate } from '@/domain/dates';
import type { LifeEvent } from '@/domain/models';
import { fullName } from '@/domain/names';
import { useFamily } from '@/state/FamilyProvider';
import { colors, fonts, fontSize, spacing, touchTarget } from '@/theme/theme';

const openProfile = (id: number) => router.push({ pathname: '/person/[id]', params: { id: String(id) } });

/** Family chronicle: upcoming anniversaries and a timeline of the whole family. */
export function HistoryScreen() {
  const family = useFamily();
  const [events, setEvents] = useState<LifeEvent[]>([]);

  useFocusEffect(
    useCallback(() => {
      family.repos.events.getAll().then(setEvents).catch(() => setEvents([]));
    }, [family.repos]),
  );

  const chronicle = useMemo(() => buildChronicle(family.graph.people.values(), events), [family.graph, events]);
  const anniversaries = useMemo(() => upcomingAnniversaries(family.graph.people.values(), new Date()), [family.graph]);

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <FlatList
        data={chronicle}
        keyExtractor={(entry) => entry.key}
        contentContainerStyle={styles.content}
        initialNumToRender={25}
        ListHeaderComponent={
          <View style={styles.header}>
            <MonoLabel>Historia rodu</MonoLabel>
            <SerifText size={fontSize.familyName} accessibilityRole="header">
              Kronika
            </SerifText>
            <Anniversaries items={anniversaries} />
            <View style={styles.sectionHeading}>
              <MonoLabel color={colors.ink}>Oś czasu · {chronicle.length}</MonoLabel>
            </View>
          </View>
        }
        ListEmptyComponent={
          <EmptyState label="Pusto" title="Brak dat" message="Dodaj daty urodzeń i wydarzenia, a pojawią się tutaj." />
        }
        renderItem={({ item }) => <ChronicleRow entry={item} />}
      />
    </SafeAreaView>
  );
}

function Anniversaries({ items }: { items: Anniversary[] }) {
  const { graph } = useFamily();
  return (
    <View style={styles.anniversaries}>
      <View style={styles.sectionHeading}>
        <MonoLabel color={colors.ink}>Najbliższe rocznice · 60 dni</MonoLabel>
      </View>
      {items.length === 0 ? (
        <BodyText color={colors.inkSecondary} style={styles.note}>
          Brak rocznic. Rocznice liczą się dla osób z pełną datą (dzień, miesiąc, rok).
        </BodyText>
      ) : (
        items.slice(0, 8).map((item) => {
          const person = graph.people.get(item.personId);
          if (!person) return null;
          const what = item.kind === 'birthday' ? `${item.years}. urodziny` : `${item.years}. rocznica śmierci`;
          const when = item.daysAway === 0 ? 'dziś' : item.daysAway === 1 ? 'jutro' : `za ${item.daysAway} dni`;
          return (
            <Pressable
              key={`${item.kind}-${item.personId}`}
              accessibilityRole="button"
              accessibilityLabel={`${fullName(person)}, ${what}, ${when}`}
              onPress={() => openProfile(person.id)}
              style={styles.row}
            >
              <MonoText color={item.daysAway === 0 ? colors.accent : colors.ink} style={styles.left}>
                {when}
              </MonoText>
              <View style={styles.text}>
                <SerifText size={20}>{fullName(person)}</SerifText>
                <BodyText color={colors.inkSecondary}>{what}</BodyText>
              </View>
            </Pressable>
          );
        })
      )}
    </View>
  );
}

function ChronicleRow({ entry }: { entry: ChronicleEntry }) {
  const { graph } = useFamily();
  const person = graph.people.get(entry.personId);
  if (!person) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${formatDate(entry.date)}: ${entry.title}, ${fullName(person)}`}
      onPress={() => openProfile(person.id)}
      style={styles.row}
    >
      <MonoText color={colors.ink} style={styles.left}>
        {formatDate(entry.date)}
      </MonoText>
      <View style={styles.text}>
        <BodyText style={styles.title}>
          {entry.title} · {fullName(person)}
        </BodyText>
        {entry.place && <BodyText color={colors.inkSecondary}>{entry.place}</BodyText>}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  header: {
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
  anniversaries: {
    paddingTop: spacing.md,
  },
  sectionHeading: {
    minHeight: touchTarget,
    justifyContent: 'flex-end',
    paddingBottom: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.ink,
  },
  note: {
    paddingVertical: spacing.md,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: touchTarget,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  left: {
    width: 86,
    paddingTop: 2,
  },
  text: {
    flex: 1,
  },
  title: {
    fontFamily: fonts.sansMedium,
  },
});
