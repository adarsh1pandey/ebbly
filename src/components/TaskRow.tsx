import { Ionicons } from '@expo/vector-icons';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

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
}

function TaskRowBase({ task, onToggle, onOpen, showReason, asWin }: Props) {
  const c = useTheme();
  const done = !!task.completedAt;
  const meta = [ENERGY_LABEL[task.energy], task.minutes ? `${task.minutes} min` : null].filter(Boolean).join(' · ');
  return (
    <View style={[styles.row, { backgroundColor: c.surface, borderColor: c.border }]}>
      <Pressable
        testID={`toggle-${task.id}`}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={done ? `Mark ${task.title} as not done` : `Mark ${task.title} as done`}
        hitSlop={10}
        onPress={() => {
          if (!done) success();
          onToggle(task);
        }}
        style={[
          styles.check,
          { borderColor: done ? c.win : c.energy[task.energy], backgroundColor: done ? c.win : 'transparent' },
        ]}
      >
        {done ? <Ionicons name="checkmark" size={16} color={c.onAccent} /> : null}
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
          style={done && !asWin ? { textDecorationLine: 'line-through', color: c.textMuted } : undefined}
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
});
