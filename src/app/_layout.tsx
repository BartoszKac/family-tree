import { IBMPlexMono_400Regular, IBMPlexMono_500Medium } from '@expo-google-fonts/ibm-plex-mono';
import { InstrumentSerif_400Regular, InstrumentSerif_400Regular_Italic } from '@expo-google-fonts/instrument-serif';
import {
  SchibstedGrotesk_400Regular,
  SchibstedGrotesk_500Medium,
  SchibstedGrotesk_600SemiBold,
} from '@expo-google-fonts/schibsted-grotesk';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/ui/EmptyState';
import { migrate } from '@/data/sqlite/schema';
import { FamilyProvider } from '@/state/FamilyProvider';
import { colors } from '@/theme/theme';

const DATABASE_NAME = 'korzenie.db';

SplashScreen.preventAutoHideAsync().catch(() => {
  /* already hidden, e.g. after a fast refresh */
});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    InstrumentSerif_400Regular,
    InstrumentSerif_400Regular_Italic,
    IBMPlexMono_400Regular,
    IBMPlexMono_500Medium,
    SchibstedGrotesk_400Regular,
    SchibstedGrotesk_500Medium,
    SchibstedGrotesk_600SemiBold,
  });
  const ready = fontsLoaded || fontError !== null;
  const [databaseError, setDatabaseError] = useState<string>();

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => undefined);
  }, [ready]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
      <SafeAreaProvider>
        {databaseError ? (
          <EmptyState
            label="Błąd bazy danych"
            title="Nie udało się otworzyć drzewa"
            message={`Zamknij aplikację i uruchom ją ponownie. Szczegóły: ${databaseError}`}
          />
        ) : (
          <SQLiteProvider
            databaseName={DATABASE_NAME}
            onInit={migrate}
            onError={(error) => setDatabaseError(error.message)}
          >
            <FamilyProvider>
              <StatusBar style="dark" />
              <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="person/[id]" />
                <Stack.Screen name="add-relative" options={{ presentation: 'modal' }} />
                <Stack.Screen name="edit-person/[id]" options={{ presentation: 'modal' }} />
                <Stack.Screen name="add-event" options={{ presentation: 'modal' }} />
              </Stack>
            </FamilyProvider>
          </SQLiteProvider>
        )}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
