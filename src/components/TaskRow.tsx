import { Ionicons } from '@expo/vector-icons';
import { memo, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';

import { success } from '../lib/haptics';
import { ENERGY_LABEL, type Task } from '../lib/types';
import { radius, space, useTheme } from '../theme';
import { Txt } from './Txt';

interface Props {
  task: Task;
  onToggle: (task: Task) => void;
  onOpen: (task: Task) => void;
  showReason?: string;
  /** On the Wins screen a done task is shown as an achievement, not crossed out. */
  asWin?: boolean;
  /** A one-tap move shown at the end of the row, like "to Today". */
  action?: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: (task: Task) => void };
}

// Tests run without the pause so they stay quick and predictable.
const TICK_MS = process.env.NODE_ENV === 'test' ? 0 : 320;

function TaskRowBase({ task, onToggle, onOpen, showReason, asWin, action }: Props) {
  const c = useTheme();
  const [ticking, setTicking] = useState(false);
  const [pop] = useState(() => new Animated.Value(1));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const done = !!task.completedAt || ticking;
  const meta = [ENERGY_LABEL[task.energy], task.minutes ? `${task.minutes} min` : null].filter(Boolean).join(' · ');
  return (
    <View style={[styles.row, { backgroundColor: c.surface, borderColor: c.border }]}>
      <Pressable
        testID={`toggle-${task.id}`}
        style={styles.checkHit}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={done ? `Mark ${task.title} as not done` : `Mark ${task.title} as done`}
        hitSlop={10}
        onPress={() => {
          if (ticking) return;
          if (task.completedAt) {
            onToggle(task);
            return;
          }
          success();
          // Show the tick fill in for a moment before the row moves to Wins.
          if (TICK_MS === 0) {
            onToggle(task);
            return;
          }
          setTicking(true);
          pop.setValue(0.6);
          Animated.spring(pop, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }).start();
          timer.current = setTimeout(() => {
            setTicking(false);
            onToggle(task);
          }, TICK_MS);
        }}
      >
        <Animated.View
          style={[
            styles.check,
            {
              borderColor: done ? c.win : c.energy[task.energy],
              backgroundColor: done ? c.win : 'transparent',
              transform: [{ scale: pop }],
            },
          ]}
        >
          {done ? <Ionicons name="checkmark" size={16} color={c.onAccent} /> : null}
        </Animated.View>
      </Pressable>
      <Pressable
        testID={`open-${task.id}`}
        accessibilityRole="button"
        accessibilityLabel={`${task.title}. ${meta}. Opens details`}
        onPress={() => onOpen(task)}
        style={styles.body}
      >
        <Txt
          variant="body"
          numberOfLines={2}
          style={done && !asWin && !ticking ? { textDecorationLine: 'line-through', color: c.textMuted } : undefined}
        >
          {task.title}
        </Txt>
        <View style={styles.meta}>
          <View style={[styles.dot, { backgroundColor: c.energy[task.energy] }]} />
          <Txt variant="caption" muted>
            {meta}
          </Txt>
          {task.repeat !== 'none' ? <Ionicons name="repeat" size={13} color={c.textMuted} /> : null}
          {showReason ? (
            <Txt variant="caption" color={c.accent}>
              {`· ${showReason}`}
            </Txt>
          ) : null}
        </View>
      </Pressable>
      {action && !done ? (
        <Pressable
          testID={`action-${task.id}`}
          accessibilityRole="button"
          accessibilityLabel={`${action.label}: ${task.title}`}
          hitSlop={6}
          onPress={() => action.onPress(task)}
          style={({ pressed }) => [styles.action, { backgroundColor: c.surfaceAlt, opacity: pressed ? 0.7 : 1 }]}
        >
          <Ionicons name={action.icon} size={18} color={c.accent} />
        </Pressable>
      ) : null}
    </View>
  );
}

export const TaskRow = memo(TaskRowBase);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    paddingLeft: space.lg,
    marginBottom: space.sm,
  },
  checkHit: { paddingVertical: space.md, paddingRight: 2 },
  check: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1, paddingVertical: space.md, paddingHorizontal: space.md, minHeight: 56, justifyContent: 'center' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2, flexWrap: 'wrap' },
  dot: { width: 7, height: 7, borderRadius: 4 },
  action: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: space.md,
  },
});
