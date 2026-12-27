import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStore } from '../../store/useStore';
import { fonts, useTheme } from '../../theme';

type IconName = keyof typeof Ionicons.glyphMap;
function icon(on: IconName, off: IconName) {
  return function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    return <Ionicons name={focused ? on : off} size={23} color={color as string} />;
  };
}

export default function TabsLayout() {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const onboarded = useStore((s) => s.settings.hasOnboarded);
  if (!onboarded) return <Redirect href="/onboarding" />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.accent,
        tabBarInactiveTintColor: c.textMuted,
        // Leave room for the phone's own navigation bar, which draws over the app on newer Android.
        tabBarStyle: {
          backgroundColor: c.surface,
          borderTopColor: c.border,
          height: 64 + insets.bottom,
          paddingTop: 6,
          paddingBottom: insets.bottom,
        },
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 12, marginBottom: 6 },
        sceneStyle: { backgroundColor: c.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Now', tabBarIcon: icon('compass', 'compass-outline') }} />
      <Tabs.Screen name="plan" options={{ title: 'Plan', tabBarIcon: icon('layers', 'layers-outline') }} />
      <Tabs.Screen name="wins" options={{ title: 'Wins', tabBarIcon: icon('sparkles', 'sparkles-outline') }} />
      <Tabs.Screen
        name="settings"
        options={{ title: 'You', tabBarIcon: icon('person-circle', 'person-circle-outline') }}
      />
    </Tabs>
  );
}
