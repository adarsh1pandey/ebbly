import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStore } from '../store/useStore';
import { fonts, radius, space, useTheme } from '../theme';
import { Txt } from './Txt';

const SHOW_MS = 4500;

/** A short message after finishing or deleting something, with Undo. */
export function Toast() {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useStore((s) => s.toast);
  // The celebration card has the stage; the toast waits behind it.
  const celebrating = useStore((s) => !!s.celebration);
  const undo = useStore((s) => s.undo);
  const dismiss = useStore((s) => s.dismissToast);
  const [slide] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!toast) return;
    slide.setValue(0);
    Animated.timing(slide, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    AccessibilityInfo.announceForAccessibility?.(toast.message);
    const t = setTimeout(() => {
      // Only clear this toast, not a newer one.
      if (useStore.getState().toast?.key === toast.key) dismiss();
    }, SHOW_MS);
    return () => clearTimeout(t);
  }, [toast, dismiss, slide]);

  if (!toast || celebrating) return null;
  const translateY = slide.interpolate({ inputRange: [0, 1], outputRange: [24, 0] });
  const inverse = c.scheme === 'dark' ? c.surfaceAlt : c.text;
  const onInverse = c.scheme === 'dark' ? c.text : c.bg;

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: insets.bottom + 76 }]}>
      <Animated.View
        testID="toast"
        accessibilityLiveRegion="polite"
        style={[styles.toast, { backgroundColor: inverse, opacity: slide, transform: [{ translateY }] }]}
      >
        <Ionicons
          name={toast.undo?.kind === 'delete' ? 'trash-outline' : 'water'}
          size={18}
          color={toast.undo?.kind === 'delete' ? onInverse : c.energy.medium}
        />
        <Txt variant="label" color={onInverse} style={styles.msg} numberOfLines={2}>
          {toast.message}
        </Txt>
        {toast.undo ? (
          <Pressable
            testID="toast-undo"
            accessibilityRole="button"
            accessibilityLabel="Undo"
            hitSlop={10}
            onPress={undo}
            style={styles.undo}
          >
            <Txt variant="label" color={c.scheme === 'dark' ? c.accent : c.accentSoft} style={styles.undoText}>
              Undo
            </Txt>
          </Pressable>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: space.lg },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    borderRadius: radius.md,
    paddingLeft: space.lg,
    paddingRight: space.sm,
    minHeight: 52,
    maxWidth: 560,
    width: '100%',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  msg: { flex: 1, paddingVertical: space.sm },
  undo: { paddingHorizontal: space.md, paddingVertical: space.sm, minHeight: 44, justifyContent: 'center' },
  undoText: { fontFamily: fonts.semibold },
});
