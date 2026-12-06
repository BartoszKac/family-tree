import { router } from 'expo-router';
import { useMemo } from 'react';
import { SectionList, StyleSheet, View } from 'react-native';

import { buildGenerationSections } from '@/domain/generations';
import type { Kinship } from '@/domain/kinship';
import type { PersonId } from '@/domain/models';
import { lifespan } from '@/domain/personFormat';
import { describeRelationship } from '@/domain/relationshipFinder';
import { colors, spacing } from '@/theme/theme';

import { PersonRow } from '../people/PersonRow';
import { MonoLabel } from '../ui/Typography';

/** Above grandparents the section title already says it all, and labels get too long. */
const MIN_LABELLED_OFFSET = -2;

interface GenerationListProps {
  kinship: Kinship;
  focusId: PersonId;
}

/** Ancestors above, descendants below the focus person, one section per generation. */
export function GenerationList({ kinship, focusId }: GenerationListProps) {
  const sections = useMemo(
    () =>
      buildGenerationSections(kinship, focusId).map((section) => ({
        title: section.title,
        data: section.people,
        showRelation: section.offset >= MIN_LABELLED_OFFSET,
      })),
    [kinship, focusId],
  );

  return (
    <SectionList
      sections={sections}
      keyExtractor={(person, index) => `${person.id}-${index}`}
      contentContainerStyle={styles.list}
      stickySectionHeadersEnabled={false}
      renderSectionHeader={({ section }) => (
        <View style={styles.header}>
          <MonoLabel color={colors.ink}>
            {section.title} · {section.data.length}
          </MonoLabel>
        </View>
      )}
      renderItem={({ item, section }) => (
        <PersonRow
          person={item}
          relation={section.showRelation ? (describeRelationship(kinship, focusId, item.id)?.label ?? '') : undefined}
          meta={lifespan(item)}
          onPress={() => router.push({ pathname: '/person/[id]', params: { id: String(item.id) } })}
        />
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  header: {
    paddingTop: spacing.xl,
    paddingBottom: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.ink,
  },
});
