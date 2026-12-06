import { Tabs } from 'expo-router';

import { BottomBar, type TabRoute } from '@/components/navigation/BottomBar';
import { colors } from '@/theme/theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.background } }}
      tabBar={({ state, navigateToTab }) => (
        <BottomBar
          active={state.routes[state.index].name as TabRoute}
          onNavigate={(name) => {
            const route = state.routes.find((candidate) => candidate.name === name);
            if (route) navigateToTab(route.key);
          }}
        />
      )}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="people" />
      <Tabs.Screen name="history" />
      <Tabs.Screen name="archive" />
    </Tabs>
  );
}
