import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '../components/Button';
import { Txt } from '../components/Txt';
import { useStore } from '../store/useStore';
import { space, useTheme } from '../theme';

const PAGES: { icon: keyof typeof Ionicons.glyphMap; title: string; body: string }[] = [
  {
    icon: 'leaf-outline',
    title: 'A to-do app that doesn’t guilt you.',
    body: 'No red overdue piles. Each morning starts clean, and anything unfinished waits quietly in Later.',
  },
  {
    icon: 'water-outline',
    title: 'Plan around your energy.',
    body: 'Tell Ebbly how you feel and how much time you have. It suggests the few things that actually fit right now.',
  },
  {
    icon: 'flower-outline',
    title: 'Watch something grow.',
    body: 'Every small thing you finish waters your plant and may turn up a keepsake. Rest days are built in, so it never wilts.',
  },
  {
    icon: 'lock-closed-outline',
    title: 'Yours alone.',
    body: 'No account, no ads, works offline. Your tasks stay on this phone, and you can back them up any time.',
  },
];

export default function Onboarding() {
  const c = useTheme();
  const [page, setPage] = useState(0);
  const update = useStore((s) => s.updateSettings);
  const addTask = useStore((s) => s.addTask);
  const hasTasks = useStore((s) => s.tasks.length > 0);
  const p = PAGES[page];
  const last = page === PAGES.length - 1;

  const finish = () => {
    if (!hasTasks) {
      addTask({ title: 'Drink a glass of water', energy: 'low', minutes: 5, bucket: 'today' });
      addTask({ title: 'Brain dump everything on my mind', energy: 'medium', minutes: 10, bucket: 'today' });
      addTask({ title: 'Try Ebbly’s focus timer on one task', energy: 'low', minutes: 5, bucket: 'inbox' });
    }
    update({ hasOnboarded: true, lastFreshStart: undefined });
    router.replace('/');
  };

  return (
    <SafeAreaView style={[styles.wrap, { backgroundColor: c.bg }]} testID="onboarding">
      <View style={styles.top}>
        <View style={[styles.badge, { backgroundColor: c.accentSoft }]}>
          <Ionicons name={p.icon} size={40} color={c.accent} />
        </View>
        <Txt variant="display" style={styles.center} accessibilityRole="header">
          {p.title}
        </Txt>
        <Txt variant="body" muted style={[styles.center, { maxWidth: 420 }]}>
          {p.body}
        </Txt>
      </View>
      <View style={styles.dots} accessible accessibilityLabel={`Page ${page + 1} of ${PAGES.length}`}>
        {PAGES.map((_, i) => (
          <View
            key={i}
            style={[styles.dot, { backgroundColor: i === page ? c.accent : c.border, width: i === page ? 22 : 8 }]}
          />
        ))}
      </View>
      <View style={styles.actions}>
        <Button
          testID="onboarding-next"
          label={last ? 'Start my day' : 'Next'}
          onPress={() => (last ? finish() : setPage(page + 1))}
        />
        {!last ? <Button kind="ghost" label="Skip" onPress={finish} /> : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: space.xl, justifyContent: 'space-between' },
  top: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.lg },
  badge: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.md,
  },
  center: { textAlign: 'center' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginBottom: space.xl },
  dot: { height: 8, borderRadius: 4 },
  actions: { gap: space.sm, maxWidth: 420, width: '100%', alignSelf: 'center' },
});
