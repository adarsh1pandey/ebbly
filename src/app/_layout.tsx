import { Fraunces_400Regular_Italic, Fraunces_600SemiBold, useFonts as useFraunces } from '@expo-google-fonts/fraunces';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, useFonts as useInter } from '@expo-google-fonts/inter';
import * as Notifications from 'expo-notifications';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Celebrate } from '../components/Celebrate';
import { ErrorBoundary as Boundary } from '../components/ErrorBoundary';
import { Toast } from '../components/Toast';
import { useStore } from '../store/useStore';
import { ThemeProvider, useTheme } from '../theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

export { Boundary as ErrorBoundary };

// Sheets opened straight from a link still have the tabs underneath to go back to.
export const unstable_settings = { anchor: '(tabs)' };

function Navigator() {
  const c = useTheme();
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(c.bg).catch(() => {});
  }, [c.bg]);
  return (
    <>
      <StatusBar style={c.scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: c.bg },
          animation: 'fade_from_bottom',
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="task/[id]" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="focus/[id]" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
        <Stack.Screen name="fresh-start" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="garden" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="onboarding" options={{ gestureEnabled: false, animation: 'fade' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [frauncesLoaded, frauncesError] = useFraunces({ Fraunces_600SemiBold, Fraunces_400Regular_Italic });
  const [interLoaded, interError] = useInter({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold });
  const hydrated = useStore((s) => s.hydrated);
  const fontsReady = (frauncesLoaded || !!frauncesError) && (interLoaded || !!interError);
  const ready = fontsReady && hydrated;

  useEffect(() => {
    if (!ready) return;
    SplashScreen.hideAsync().catch(() => {});
    const check = () => {
      const { settings, runFreshStart } = useStore.getState();
      if (!settings.hasOnboarded) return;
      // Only the first check of a new day offers the fresh start, so closing it keeps it closed.
      const moved = runFreshStart();
      if (moved > 0 && useStore.getState().pendingFreshStart.length > 0) router.push('/fresh-start');
    };
    const first = setTimeout(check, 0);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') check();
    });
    return () => {
      clearTimeout(first);
      sub.remove();
    };
  }, [ready]);

  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <Navigator />
        <Toast />
        <Celebrate />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
