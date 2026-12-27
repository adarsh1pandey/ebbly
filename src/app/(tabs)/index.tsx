import { router } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { Button } from '../../components/Button';
import { Chip } from '../../components/Chip';
import { Empty } from '../../components/Empty';
import { EnergyPicker } from '../../components/EnergyPicker';
import { GardenStrip } from '../../components/GardenStrip';
import { QuickAdd } from '../../components/QuickAdd';
import { Screen } from '../../components/Screen';
import { Section } from '../../components/Section';
import { TaskRow } from '../../components/TaskRow';
import { Txt } from '../../components/Txt';
import { useDoneToday, useOpenTasks, useTaskActions } from '../../hooks';
import { greeting, toLocalDate } from '../../lib/dates';
import { isOpen, suggest } from '../../lib/planner';
import { useStore } from '../../store/useStore';
import { space, useTheme } from '../../theme';

const TIMES = [
  { label: '5 min', value: 5 },
  { label: '15 min', value: 15 },
  { label: '30 min', value: 30 },
  { label: '1 hour', value: 60 },
  { label: '2 hours+', value: 180 },
];

export default function NowScreen() {
  const c = useTheme();
  const energy = useStore((s) => s.energy);
  const minutes = useStore((s) => s.minutesAvailable);
  const setEnergy = useStore((s) => s.setEnergy);
  const setMinutes = useStore((s) => s.setMinutes);
  const limit = useStore((s) => s.settings.todayLimit);
  const openTasks = useStore(useShallow((s) => s.tasks.filter(isOpen)));
  const todayTasks = useOpenTasks('today');
  const doneToday = useDoneToday();
  const celebrations = useStore((s) => s.settings.celebrations);
  const actions = useTaskActions();

  const today = toLocalDate();
  const picks = useMemo(() => suggest(openTasks, energy, minutes, today), [openTasks, energy, minutes, today]);
  const pickIds = new Set(picks.map((p) => p.task.id));
  const restOfToday = todayTasks.filter((t) => !pickIds.has(t.id));
  const now = new Date();

  return (
    <Screen testID="now-screen">
      <Txt variant="label" muted>
        {`${greeting(now.getHours())} · ${now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}`}
      </Txt>
      <Txt variant="display" accessibilityRole="header" style={{ marginTop: space.xs }}>
        What fits right now?
      </Txt>

      {celebrations ? <GardenStrip /> : null}

      <Txt variant="label" muted style={styles.ask}>
        How&apos;s your energy?
      </Txt>
      <EnergyPicker value={energy} onChange={setEnergy} />

      <Txt variant="label" muted style={styles.ask}>
        How much time do you have?
      </Txt>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipScroll}
        contentContainerStyle={styles.chips}
        accessibilityRole="radiogroup"
        accessibilityLabel="Time available"
      >
        {TIMES.map((t) => (
          <Chip
            key={t.value}
            testID={`time-${t.value}`}
            label={t.label}
            selected={minutes === t.value}
            onPress={() => setMinutes(t.value)}
          />
        ))}
      </ScrollView>

      <Section title="Try one of these">
        {picks.length === 0 ? (
          openTasks.length === 0 ? (
            <Empty
              icon="leaf-outline"
              title="Your head is clear"
              body="Add anything on your mind below. No dates needed."
            />
          ) : (
            <Empty
              icon="cafe-outline"
              title="Nothing fits right now, and that's okay"
              body="Rest counts too. Try more time or a different energy if you want to see more."
            />
          )
        ) : (
          <>
            {picks.map((p) => (
              <TaskRow
                key={p.task.id}
                task={p.task}
                onToggle={actions.onToggle}
                onOpen={actions.onOpen}
                showReason={p.reason}
              />
            ))}
            <Button
              testID="start-focus"
              label={`Focus on “${picks[0].task.title}”`}
              accessibilityHint="Opens a calm timer for the first suggestion"
              icon="play"
              onPress={() => router.push({ pathname: '/focus/[id]', params: { id: picks[0].task.id } })}
              style={{ marginTop: space.sm }}
            />
          </>
        )}
      </Section>

      <Section
        title="Today"
        right={
          <Txt variant="caption" muted accessibilityLabel={`${todayTasks.length} of ${limit} planned`}>
            {`${todayTasks.length} of ${limit}`}
          </Txt>
        }
      >
        {todayTasks.length > limit ? (
          <View style={[styles.note, { backgroundColor: c.energySoft.high }]}>
            <Txt variant="caption">
              That&apos;s a full day. It&apos;s fine to move a few to Later. They&apos;ll wait without nagging.
            </Txt>
          </View>
        ) : null}
        {restOfToday.map((t) => (
          <TaskRow key={t.id} task={t} onToggle={actions.onToggle} onOpen={actions.onOpen} />
        ))}
        {todayTasks.length === 0 ? (
          <Txt variant="body" muted style={{ marginBottom: space.md }}>
            Nothing planned. That&apos;s allowed. Add a thing or two if you like.
          </Txt>
        ) : restOfToday.length === 0 ? (
          <Txt variant="body" muted style={{ marginBottom: space.md }}>
            Everything on today&apos;s list is in the picks above.
          </Txt>
        ) : null}
        <QuickAdd bucket="today" placeholder="Add to today…" />
        {doneToday.length > 0 && !celebrations ? (
          <Txt variant="label" color={c.win} style={{ marginTop: space.lg }} testID="done-today">
            {doneToday.length === 1
              ? 'You finished 1 thing today. Nice.'
              : `You finished ${doneToday.length} things today. Nice.`}
          </Txt>
        ) : null}
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  ask: { marginTop: space.xl, marginBottom: space.sm },
  chipScroll: { marginHorizontal: -space.xl, flexGrow: 0 },
  chips: { flexDirection: 'row', gap: space.sm, paddingHorizontal: space.xl },
  note: { padding: space.md, borderRadius: 12, marginBottom: space.md },
});
