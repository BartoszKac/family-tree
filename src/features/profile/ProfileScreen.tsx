import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Pencil } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PersonRow } from '@/components/people/PersonRow';
import { MediaGrid } from '@/components/profile/MediaGrid';
import { PrintPortrait } from '@/components/profile/PrintPortrait';
import { Section } from '@/components/profile/Section';
import { TimelineRow } from '@/components/profile/TimelineRow';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { LinkedText } from '@/components/ui/LinkedText';
import { Skeleton } from '@/components/ui/Skeleton';
import { TopBar } from '@/components/ui/TopBar';
import { BodyText, MonoLabel, SerifText } from '@/components/ui/Typography';
import { yearOf } from '@/domain/dates';
import type { Person } from '@/domain/models';
import { fullName, isUnnamed } from '@/domain/names';
import { birthSentence, cardNumber, lifespan } from '@/domain/personFormat';
import { useFamily } from '@/state/FamilyProvider';
import { useRelationToMe } from '@/state/useRelationToMe';
import { borderWidth, colors, fontSize, radius, spacing } from '@/theme/theme';

import { closestRelatives } from './closestRelatives';
import { usePersonRecords } from './usePersonRecords';

const goBack = () => (router.canGoBack() ? router.back() : router.navigate('/'));

export function ProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const family = useFamily();
  const person = family.graph.people.get(Number(id));

  if (!person) {
    return (
      <SafeAreaView style={styles.screen}>
        <TopBar title="Karta osoby" left={<IconButton icon={ArrowLeft} label="Wstecz" onPress={goBack} />} />
        <EmptyState label="Brak karty" title="Nie znaleziono osoby" message="Ta karta mogła zostać usunięta." />
      </SafeAreaView>
    );
  }

  return <PersonProfile person={person} />;
}

function PersonProfile({ person }: { person: Person }) {
  const family = useFamily();
  const records = usePersonRecords(person.id);
  const relatives = closestRelatives(family.kinship, person.id);
  const isCentral = family.centralId === person.id;
  const relationToMe = useRelationToMe(person.id);
  const toggleEnded = async (partnershipId: number, ended: boolean) => {
    await family.repos.relationships.setEnded(partnershipId, ended);
    await family.reload();
  };
  const openProfile = (id: number) => router.push({ pathname: '/person/[id]', params: { id: String(id) } });

  return (
    <SafeAreaView style={styles.screen}>
      <TopBar
        title={`Karta osoby · ${cardNumber(person)}`}
        left={<IconButton icon={ArrowLeft} label="Wstecz" onPress={goBack} />}
        right={
          <IconButton
            icon={Pencil}
            label="Edytuj kartę"
            onPress={() => router.push({ pathname: '/edit-person/[id]', params: { id: String(person.id) } })}
          />
        }
      />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <View style={styles.heroText}>
            {isCentral && (
              <View style={styles.badge}>
                <MonoLabel color={colors.accent}>To Ty</MonoLabel>
              </View>
            )}
            <SerifText size={fontSize.profileName} accessibilityRole="header">
              {isUnnamed(person) ? fullName(person) : person.firstName || person.lastName}
              {person.firstName && person.lastName ? `\n${person.lastName}` : ''}
            </SerifText>
            <MonoLabel>{birthSentence(person)}</MonoLabel>
            {person.maidenName && <MonoLabel>z domu {person.maidenName}</MonoLabel>}
            {person.shortNote && (
              <SerifText size={20} italic color={colors.inkSecondary}>
                {person.shortNote}
              </SerifText>
            )}
            {relationToMe && (
              <View style={styles.relation}>
                <MonoLabel color={colors.ink}>Dla Ciebie: {relationToMe.label}</MonoLabel>
                {relationToMe.commonAncestor && (
                  <MonoLabel>Wspólny przodek: {fullName(relationToMe.commonAncestor)}</MonoLabel>
                )}
              </View>
            )}
          </View>
          <PrintPortrait person={person} />
        </View>

        <Section title="Najbliżsi">
          {relatives.length === 0 ? (
            <BodyText color={colors.inkSecondary} style={styles.empty}>
              Brak dopisanych krewnych.
            </BodyText>
          ) : (
            relatives.map(({ person: relative, label, partnership }) => (
              <View key={`${label}-${relative.id}`}>
                <PersonRow
                  person={relative}
                  relation={label}
                  meta={String(yearOf(relative.birthDate) ?? lifespan(relative))}
                  onPress={() => openProfile(relative.id)}
                />
                {partnership && (
                  <Button
                    title={partnership.ended ? 'Przywróć związek' : 'Zakończ związek (rozwód, rozstanie)'}
                    variant="text"
                    onPress={() => toggleEnded(partnership.id, !partnership.ended)}
                  />
                )}
              </View>
            ))
          )}
        </Section>

        <Section
          title="Oś życia"
          action={
            <Button
              title="+ Wydarzenie"
              variant="text"
              onPress={() => router.push({ pathname: '/add-event', params: { personId: String(person.id) } })}
            />
          }
        >
          {records.loading ? (
            <RecordsSkeleton />
          ) : records.events.length === 0 ? (
            <BodyText color={colors.inkSecondary} style={styles.empty}>
              Brak wydarzeń. Dodaj pierwsze, np. chrzest albo przeprowadzkę.
            </BodyText>
          ) : (
            records.events.map((event) => <TimelineRow key={event.id} event={event} />)
          )}
        </Section>

        <Section
          title={`Archiwum · ${records.media.length}`}
          action={<Button title="Wszystko" variant="text" onPress={() => router.navigate('/archive')} />}
        >
          {records.loading ? (
            <RecordsSkeleton />
          ) : records.media.length === 0 ? (
            <BodyText color={colors.inkSecondary} style={styles.empty}>
              Brak zdjęć i dokumentów.
            </BodyText>
          ) : (
            <MediaGrid media={records.media} />
          )}
        </Section>

        {person.notes && (
          <Section title="Notatki">
            <LinkedText style={styles.empty}>{person.notes}</LinkedText>
          </Section>
        )}

        <View style={styles.footer}>
          {!isCentral && (
            <Button title="Ustaw jako „Ty”" variant="text" onPress={() => family.setCentral(person.id)} />
          )}
          <Button
            title="Pokaż w drzewie"
            variant="secondary"
            onPress={() => {
              family.focus(person.id);
              router.navigate('/');
            }}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function RecordsSkeleton() {
  return (
    <View style={styles.skeleton}>
      <Skeleton width="100%" height={20} />
      <Skeleton width="70%" height={20} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.xxl,
    paddingBottom: spacing.xxxl,
  },
  hero: {
    flexDirection: 'row',
    gap: spacing.lg,
    alignItems: 'flex-start',
  },
  heroText: {
    flex: 1,
    gap: spacing.sm,
  },
  badge: {
    alignSelf: 'flex-start',
    borderWidth,
    borderColor: colors.accent,
    borderRadius: radius.card,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
  },
  empty: {
    paddingVertical: spacing.md,
  },
  relation: {
    gap: spacing.xxs,
    paddingTop: spacing.sm,
    borderTopWidth: borderWidth,
    borderTopColor: colors.line,
  },
  skeleton: {
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  footer: {
    gap: spacing.md,
  },
});
