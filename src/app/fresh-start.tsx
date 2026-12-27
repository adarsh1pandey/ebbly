import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { Button } from '../components/Button';
import { Screen } from '../components/Screen';
import { Txt } from '../components/Txt';
import { tap } from '../lib/haptics';
import { ENERGY_LABEL } from '../lib/types';
import { useStore } from '../store/useStore';
import { radius, space, useTheme } from '../theme';

export default function FreshStart() {
  const c = useTheme();
  // Take the list once, then clear it, so closing the sheet any way (even with Back) means "start fresh"
  // and it doesn't come back.
  const [ids] = useState(() => useStore.getState().pendingFreshStart);
  useEffect(() => {
    if (useStore.getState().pendingFreshStart.length) useStore.setState({ pendingFreshStart: [] });
  }, []);
  const tasks = useStore(useShallow((s) => s.tasks.filter((t) => ids.includes(t.id) && !t.completedAt)));
  const accept = useStore((s) => s.acceptFreshStart);
  const limit = useStore((s) => s.settings.todayLimit);
  const [picked, setPicked] = useState<string[]>([]);

  const finish = (keep: string[]) => {
    accept(keep);
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const toggle = (id: string) => {
    tap();
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  };

  return (
    <Screen testID="fresh-start">
      <View style={[styles.badge, { backgroundColor: c.accentSoft }]}>
        <Ionicons name="sunny-outline" size={30} color={c.accent} />
      </View>
      <Txt variant="display" accessibilityRole="header">
        New day, clean slate.
      </Txt>
      <Txt variant="body" muted style={{ marginTop: space.sm }}>
        {ids.length === 1
          ? 'One thing from before moved to Later, so today starts light. Want it back today?'
          : `${ids.length} things from before moved to Later, so today starts light. Pick any you want back today.`}
      </Txt>

      <View style={{ marginTop: space.xl, gap: space.sm }}>
        {tasks.map((t) => {
          const on = picked.includes(t.id);
          return (
            <Pressable
              key={t.id}
              testID={`fresh-${t.id}`}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              accessibilityLabel={t.title}
              onPress={() => toggle(t.id)}
              style={[
                styles.item,
                { borderColor: on ? c.accent : c.border, backgroundColor: on ? c.accentSoft : c.surface },
              ]}
            >
              <Ionicons name={on ? 'checkbox' : 'square-outline'} size={22} color={on ? c.accent : c.textMuted} />
              <View style={{ flex: 1 }}>
                <Txt variant="body">{t.title}</Txt>
                <Txt variant="caption" muted>
                  {`${ENERGY_LABEL[t.energy]}${t.minutes ? ` · ${t.minutes} min` : ''}`}
                </Txt>
              </View>
            </Pressable>
          );
        })}
      </View>

      {picked.length > limit ? (
        <Txt variant="caption" muted style={{ marginTop: space.md }}>
          {`That's more than your usual ${limit}. Fine if you're feeling it.`}
        </Txt>
      ) : null}

      <View style={{ marginTop: space.xl, gap: space.sm }}>
        <Button
          testID="fresh-keep"
          label={picked.length ? `Bring back ${picked.length}` : 'Start fresh'}
          onPress={() => finish(picked)}
        />
        {picked.length ? <Button kind="ghost" label="Start fresh instead" onPress={() => finish([])} /> : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  badge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.lg,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderWidth: 1.5,
    borderRadius: radius.md,
    padding: space.lg,
    minHeight: 56,
  },
});
