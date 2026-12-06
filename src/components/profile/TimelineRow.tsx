import { StyleSheet, View } from 'react-native';

import { formatDate, UNKNOWN_DATE, yearOf } from '@/domain/dates';
import { eventTitle } from '@/domain/eventLabels';
import type { LifeEvent } from '@/domain/models';
import { colors, fonts, spacing } from '@/theme/theme';

import { BodyText, MonoText } from '../ui/Typography';

/** Register-style row: year in mono on the left, title and place on the right. */
export function TimelineRow({ event }: { event: LifeEvent }) {
  const year = yearOf(event.date);
  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={`${formatDate(event.date) ?? UNKNOWN_DATE}: ${eventTitle(event)}, ${event.place}`}
    >
      <MonoText color={colors.ink} style={styles.year}>
        {year ?? '—'}
      </MonoText>
      <View style={styles.text}>
        <BodyText style={styles.title}>{eventTitle(event)}</BodyText>
        {event.place ? <BodyText color={colors.inkSecondary}>{event.place}</BodyText> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  year: {
    width: 44,
    paddingTop: 2,
  },
  text: {
    flex: 1,
  },
  title: {
    fontFamily: fonts.sansMedium,
  },
});
