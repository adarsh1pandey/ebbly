import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Chip } from '../../components/Chip';
import { Empty } from '../../components/Empty';
import { QuickAdd } from '../../components/QuickAdd';
import { Screen } from '../../components/Screen';
import { TaskRow } from '../../components/TaskRow';
import { Txt } from '../../components/Txt';
import { useOpenTasks, useTaskActions } from '../../hooks';
import { tap } from '../../lib/haptics';
import { useStore } from '../../store/useStore';
import { ENERGY_LABEL, type Bucket, type Energy } from '../../lib/types';
import { radius, space, useTheme } from '../../theme';

const TABS: { key: Bucket; label: string; empty: string }[] = [
  { key: 'inbox', label: 'Inbox', empty: 'Your brain dump lives here. Nothing in it has a deadline.' },
  { key: 'today', label: 'Today', empty: 'Nothing picked for today yet.' },
  { key: 'later', label: 'Later', empty: 'Things you set aside wait here, quietly.' },
];

export default function PlanScreen() {
  const c = useTheme();
  const [bucket, setBucket] = useState<Bucket>('inbox');
  const [filter, setFilter] = useState<Energy | 'all'>('all');
  const lists = { inbox: useOpenTasks('inbox'), today: useOpenTasks('today'), later: useOpenTasks('later') };
  const actions = useTaskActions();
  const moveTo = useStore((s) => s.moveTo);
  const rowAction =
    bucket === 'today'
      ? {
          icon: 'arrow-forward-circle-outline' as const,
          label: 'Move to Later',
          onPress: (t: { id: string }) => moveTo(t.id, 'later'),
        }
      : {
          icon: 'sunny-outline' as const,
          label: 'Move to Today',
          onPress: (t: { id: string }) => {
            tap();
            moveTo(t.id, 'today');
          },
        };
  const items = lists[bucket].filter((t) => filter === 'all' || t.energy === filter);
  const tab = TABS.find((t) => t.key === bucket)!;

  return (
    <Screen testID="plan-screen">
      <Txt variant="display" accessibilityRole="header">
        Plan
      </Txt>
      <Txt variant="body" muted style={{ marginTop: space.xs, marginBottom: space.lg }}>
        Dump it all here. Pull things into Today only when you want to.
      </Txt>

      <View style={[styles.segment, { backgroundColor: c.surfaceAlt }]} accessibilityRole="tablist">
        {TABS.map((t) => {
          const on = t.key === bucket;
          return (
            <Pressable
              key={t.key}
              testID={`bucket-${t.key}`}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${t.label}, ${lists[t.key].length} tasks`}
              onPress={() => {
                tap();
                setBucket(t.key);
              }}
              style={[styles.seg, on && { backgroundColor: c.surface, borderColor: c.border }]}
            >
              <Txt variant="label" color={on ? c.text : c.textMuted}>
                {`${t.label} ${lists[t.key].length}`}
              </Txt>
            </Pressable>
          );
        })}
      </View>

      <View style={{ marginTop: space.lg }}>
        <QuickAdd bucket={bucket} placeholder={`Add to ${tab.label.toLowerCase()}…`} />
      </View>

      <View style={styles.filters} accessibilityRole="radiogroup" accessibilityLabel="Filter by energy">
        {(['all', 'low', 'medium', 'high'] as const).map((f) => (
          <Chip
            key={f}
            testID={`filter-${f}`}
            label={f === 'all' ? 'All' : ENERGY_LABEL[f]}
            selected={filter === f}
            onPress={() => setFilter(f)}
            tint={f === 'all' ? undefined : c.energy[f]}
            tintSoft={f === 'all' ? undefined : c.energySoft[f]}
          />
        ))}
      </View>

      {items.length === 0 ? (
        <Empty
          icon={bucket === 'later' ? 'time-outline' : 'file-tray-outline'}
          title={filter === 'all' ? tab.empty : 'Nothing with that energy here.'}
        />
      ) : (
        items.map((t) => (
          <TaskRow key={t.id} task={t} onToggle={actions.onToggle} onOpen={actions.onOpen} action={rowAction} />
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  segment: { flexDirection: 'row', borderRadius: radius.pill, padding: 4 },
  seg: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.md, marginBottom: space.lg },
});
