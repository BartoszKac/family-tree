import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts, fontSize, spacing, touchTarget } from '@/theme/theme';

export interface ViewTab<K extends string> {
  key: K;
  label: string;
}

interface ViewTabsProps<K extends string> {
  tabs: readonly ViewTab<K>[];
  active: K;
  onChange(key: K): void;
}

/** Text tabs; the active one is underlined with the accent colour. */
export function ViewTabs<K extends string>({ tabs, active, onChange }: ViewTabsProps<K>) {
  return (
    <View style={styles.row} accessibilityRole="tablist">
      {tabs.map((tab) => {
        const isActive = tab.key === active;
        return (
          <Pressable
            key={tab.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            onPress={() => onChange(tab.key)}
            style={styles.tab}
          >
            <Text style={[styles.label, isActive && styles.activeLabel]}>{tab.label}</Text>
            <View style={[styles.underline, isActive && styles.activeUnderline]} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  tab: {
    minHeight: touchTarget,
    justifyContent: 'flex-end',
  },
  label: {
    fontFamily: fonts.sans,
    fontSize: fontSize.body,
    color: colors.inkSecondary,
    paddingBottom: spacing.sm,
  },
  activeLabel: {
    fontFamily: fonts.sansMedium,
    color: colors.ink,
  },
  underline: {
    height: 2,
    marginBottom: -1,
  },
  activeUnderline: {
    backgroundColor: colors.accent,
  },
});
