import { router } from 'expo-router';
import { Archive, BookOpen, GitFork, Plus, Users, type LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { borderWidth, colors, fonts, sizes, spacing, touchTarget } from '@/theme/theme';

import { Icon } from '../ui/Icon';

export type TabRoute = 'index' | 'people' | 'history' | 'archive';

const TABS: Record<TabRoute, { label: string; icon: LucideIcon }> = {
  index: { label: 'Drzewo', icon: GitFork },
  people: { label: 'Osoby', icon: Users },
  history: { label: 'Historia', icon: BookOpen },
  archive: { label: 'Archiwum', icon: Archive },
};

interface BottomBarProps {
  active: TabRoute;
  onNavigate(route: TabRoute): void;
}

/** Bottom navigation: four tabs around a square accent "+" button. */
export function BottomBar({ active, onNavigate }: BottomBarProps) {
  const insets = useSafeAreaInsets();
  const renderTab = (route: TabRoute) => {
    const { label, icon } = TABS[route];
    const isActive = route === active;
    const color = isActive ? colors.ink : colors.inkSecondary;
    return (
      <Pressable
        key={route}
        accessibilityRole="tab"
        accessibilityLabel={label}
        accessibilityState={{ selected: isActive }}
        onPress={() => onNavigate(route)}
        style={styles.tab}
      >
        <View style={[styles.marker, isActive && styles.markerActive]} />
        <Icon icon={icon} color={color} size={22} />
        <Text style={[styles.label, { color }]}>{label}</Text>
      </Pressable>
    );
  };

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]} accessibilityRole="tablist">
      {renderTab('index')}
      {renderTab('people')}
      <View style={styles.tab}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dodaj osobę"
          onPress={() => router.push('/add-relative')}
          style={({ pressed }) => [styles.add, pressed && styles.addPressed]}
        >
          <Icon icon={Plus} color={colors.onInk} size={26} />
        </Pressable>
      </View>
      {renderTab('history')}
      {renderTab('archive')}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: borderWidth,
    borderTopColor: colors.line,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: touchTarget + spacing.lg,
    gap: 2,
    paddingTop: spacing.sm,
  },
  marker: {
    position: 'absolute',
    top: -borderWidth,
    width: 28,
    height: 2,
  },
  markerActive: {
    backgroundColor: colors.accent,
  },
  label: {
    fontFamily: fonts.sans,
    fontSize: 12,
  },
  add: {
    width: sizes.addButton,
    height: sizes.addButton,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPressed: {
    opacity: 0.85,
  },
});
