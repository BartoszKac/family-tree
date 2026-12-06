import { Search } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { colors, fontSize, spacing } from '@/theme/theme';

import { IconButton } from '../ui/IconButton';
import { MonoLabel, MonoText, SerifText } from '../ui/Typography';

interface TreeHeaderProps {
  familyName: string;
  stats: string;
  onSearch(): void;
}

export function TreeHeader({ familyName, stats, onSearch }: TreeHeaderProps) {
  return (
    <View style={styles.header}>
      <View style={styles.row}>
        <View style={styles.titles}>
          <MonoLabel>Drzewo rodzinne</MonoLabel>
          <SerifText size={fontSize.familyName} numberOfLines={1} adjustsFontSizeToFit accessibilityRole="header">
            {familyName}
          </SerifText>
        </View>
        <IconButton icon={Search} label="Szukaj osoby" onPress={onSearch} />
      </View>
      <MonoText color={colors.inkSecondary} style={styles.stats}>
        {stats}
      </MonoText>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  titles: {
    flex: 1,
  },
  stats: {
    fontSize: 12,
  },
});
