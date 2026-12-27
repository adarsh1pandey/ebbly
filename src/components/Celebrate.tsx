import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Modal, Pressable, StyleSheet, View } from 'react-native';

import { success } from '../lib/haptics';
import { keepsake } from '../lib/progress';
import { useStore } from '../store/useStore';
import { radius, space, useTheme } from '../theme';
import { Button } from './Button';
import { Plant } from './Plant';
import { Txt } from './Txt';

/** A warm moment when the plant grows or a keepsake turns up. One tap closes it. */
export function Celebrate() {
  const c = useTheme();
  const cel = useStore((s) => s.celebration);
  const close = useStore((s) => s.dismissCelebration);
  const [pop] = useState(() => new Animated.Value(0));
  const [twinkle] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!cel) return;
    success();
    pop.setValue(0);
    twinkle.setValue(0);
    let loop: Animated.CompositeAnimation | null = null;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduce) => {
        if (reduce) {
          pop.setValue(1);
          return;
        }
        Animated.spring(pop, { toValue: 1, friction: 5, tension: 70, useNativeDriver: true }).start();
        loop = Animated.loop(
          Animated.timing(twinkle, {
            toValue: 1,
            duration: 1800,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        );
        loop.start();
      })
      .catch(() => pop.setValue(1));
    return () => loop?.stop();
  }, [cel, pop, twinkle]);

  if (!cel) return null;
  const found = cel.keepsakes.map((id) => keepsake(id)).filter((k) => !!k);
  const level = cel.levelUp;
  const title = level ? 'Your plant grew' : found.length > 1 ? 'You found keepsakes' : 'You found a keepsake';
  const scale = pop.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] });
  const sparkle = twinkle.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.35, 1, 0.35] });

  return (
    <Modal transparent animationType="fade" visible onRequestClose={close} statusBarTranslucent>
      <Pressable
        style={[styles.scrim, { backgroundColor: 'rgba(10,18,20,0.55)' }]}
        onPress={close}
        accessibilityLabel="Close"
      >
        <Pressable
          testID="celebrate"
          style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}
          accessibilityViewIsModal
          onPress={() => {}}
        >
          <View style={styles.hero}>
            <Animated.View style={[styles.sparkles, { opacity: sparkle }]} pointerEvents="none">
              <Ionicons name="sparkles" size={22} color={c.win} style={{ position: 'absolute', left: 6, top: 10 }} />
              <Ionicons
                name="sparkles"
                size={16}
                color={c.energy.medium}
                style={{ position: 'absolute', right: 10, top: 30 }}
              />
              <Ionicons
                name="sparkles"
                size={14}
                color={c.energy.low}
                style={{ position: 'absolute', left: 30, bottom: 26 }}
              />
            </Animated.View>
            <Animated.View style={{ transform: [{ scale }] }}>
              {level ? (
                <View style={[styles.plantBox, { backgroundColor: c.accentSoft }]}>
                  <Plant level={level.to} size={130} />
                </View>
              ) : (
                <View style={[styles.badge, { backgroundColor: c.energySoft.high }]}>
                  <Ionicons
                    name={(found[0]?.icon ?? 'sparkles') as keyof typeof Ionicons.glyphMap}
                    size={44}
                    color={c.win}
                  />
                </View>
              )}
            </Animated.View>
          </View>
          <Txt variant="title" style={styles.center} accessibilityRole="header" accessibilityLiveRegion="polite">
            {title}
          </Txt>
          {level ? (
            <Txt variant="body" muted style={styles.center}>
              {`Level ${level.to}: ${level.name}. Every small thing you finish waters it.`}
            </Txt>
          ) : null}
          {found.length ? (
            <View style={styles.list}>
              {found.map((k) => (
                <View key={k.id} style={[styles.item, { backgroundColor: c.surfaceAlt }]}>
                  <Ionicons name={k.icon as keyof typeof Ionicons.glyphMap} size={20} color={c.win} />
                  <View style={{ flex: 1 }}>
                    <Txt variant="label">{k.title}</Txt>
                    <Txt variant="caption" muted>
                      {k.hint}
                    </Txt>
                  </View>
                </View>
              ))}
            </View>
          ) : null}
          <Button testID="celebrate-close" label="Lovely" onPress={close} style={{ alignSelf: 'stretch' }} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl },
  card: {
    width: '100%',
    maxWidth: 400,
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: space.xl,
    alignItems: 'center',
    gap: space.md,
  },
  hero: { width: 170, height: 170, alignItems: 'center', justifyContent: 'center' },
  sparkles: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  plantBox: {
    width: 150,
    height: 150,
    borderRadius: 75,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 8,
  },
  badge: { width: 104, height: 104, borderRadius: 52, alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
  list: { alignSelf: 'stretch', gap: space.sm },
  item: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.md },
});
