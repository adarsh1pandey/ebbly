import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '../../components/Button';
import { Txt } from '../../components/Txt';
import { formatElapsed } from '../../lib/format';
import { success } from '../../lib/haptics';
import { ENERGY_LABEL } from '../../lib/types';
import { useStore } from '../../store/useStore';
import { space, useTheme } from '../../theme';

export default function FocusScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useTheme();
  const task = useStore((s) => s.tasks.find((t) => t.id === id));
  const complete = useStore((s) => s.complete);
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(true);
  const [finished, setFinished] = useState(false);
  const [breathe] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!running || finished) return;
    const started = Date.now() - elapsed * 1000;
    const timer = setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 500);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, finished]);

  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduce) => {
        if (reduce || cancelled) return;
        loop = Animated.loop(
          Animated.sequence([
            Animated.timing(breathe, {
              toValue: 1,
              duration: 4000,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
            Animated.timing(breathe, {
              toValue: 0,
              duration: 4000,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
          ]),
        );
        loop.start();
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      loop?.stop();
    };
  }, [breathe]);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (!task) {
    return (
      <SafeAreaView style={[styles.wrap, { backgroundColor: c.bg }]}>
        <Txt variant="title">This task is gone.</Txt>
        <Button label="Back" onPress={close} />
      </SafeAreaView>
    );
  }

  const target = (task.minutes ?? 0) * 60;
  const progress = target ? Math.min(elapsed / target, 1) : 0;
  const scale = breathe.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.06] });

  if (finished) {
    return (
      <SafeAreaView style={[styles.wrap, { backgroundColor: c.bg }]} testID="focus-finished">
        <View style={[styles.badge, { backgroundColor: c.energySoft.high }]}>
          <Ionicons name="sparkles" size={40} color={c.win} />
        </View>
        <Txt variant="display" style={styles.center} accessibilityLiveRegion="polite">
          That counts.
        </Txt>
        <Txt variant="body" muted style={styles.center} numberOfLines={3}>
          {`“${task.title}” is done${elapsed >= 60 ? ` in ${Math.round(elapsed / 60)} min` : ''}.`}
        </Txt>
        <Txt variant="caption" color={c.win} style={styles.center}>
          Finishing with the timer gives an extra drop.
        </Txt>
        <Button testID="focus-back" label="Back" onPress={close} style={styles.wide} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.wrap, { backgroundColor: c.bg }]} testID="focus-screen">
      <Txt variant="label" muted>
        {`${ENERGY_LABEL[task.energy]} energy${task.minutes ? ` · about ${task.minutes} min` : ''}`}
      </Txt>
      <Txt
        variant="title"
        style={[styles.center, { marginTop: space.sm }]}
        accessibilityRole="header"
        numberOfLines={4}
      >
        {task.title}
      </Txt>

      <View style={styles.ringBox}>
        <Animated.View
          style={[
            styles.ring,
            { borderColor: c.energySoft[task.energy], backgroundColor: c.surface, transform: [{ scale }] },
          ]}
        />
        <View style={styles.ringInner} accessible accessibilityLabel={`Time spent ${formatElapsed(elapsed)}`}>
          <Txt variant="display" style={{ fontSize: 48, lineHeight: 56 }} testID="elapsed">
            {formatElapsed(elapsed)}
          </Txt>
          <Txt variant="caption" muted>
            {!running ? 'Paused' : target && progress >= 1 ? 'Past your guess. Totally fine.' : 'Just this one thing'}
          </Txt>
        </View>
        {target ? (
          <View style={[styles.track, { backgroundColor: c.surfaceAlt }]}>
            <View
              style={{
                width: `${progress * 100}%`,
                height: '100%',
                backgroundColor: c.energy[task.energy],
                borderRadius: 3,
              }}
            />
          </View>
        ) : null}
      </View>

      <View style={styles.actions}>
        <Button
          testID="focus-done"
          label="I did it"
          icon="checkmark"
          onPress={() => {
            success();
            complete(task.id, undefined, { focused: true });
            setFinished(true);
          }}
        />
        <Button
          testID="focus-pause"
          kind="soft"
          label={running ? 'Pause' : 'Keep going'}
          icon={running ? 'pause' : 'play'}
          onPress={() => setRunning((r) => !r)}
        />
        <Button
          testID="focus-not-now"
          kind="ghost"
          label="Not now"
          onPress={close}
          accessibilityHint="Leaves without changing anything"
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl, gap: space.md },
  center: { textAlign: 'center' },
  ringBox: { alignItems: 'center', justifyContent: 'center', marginVertical: space.xxl, width: 260, height: 260 },
  ring: { position: 'absolute', width: 240, height: 240, borderRadius: 120, borderWidth: 14 },
  ringInner: { alignItems: 'center' },
  track: { position: 'absolute', bottom: -space.lg, width: 160, height: 6, borderRadius: 3, overflow: 'hidden' },
  badge: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center' },
  actions: { alignSelf: 'stretch', gap: space.sm, maxWidth: 420, width: '100%' },
  wide: { alignSelf: 'stretch', marginTop: space.xl },
});
