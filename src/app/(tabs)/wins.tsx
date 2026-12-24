import { StyleSheet, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { Empty } from '../../components/Empty';
import { Screen } from '../../components/Screen';
import { Section } from '../../components/Section';
import { TaskRow } from '../../components/TaskRow';
import { Txt } from '../../components/Txt';
import { useTaskActions } from '../../hooks';
import { addDays, friendlyDay, toLocalDate } from '../../lib/dates';
import { daysShowedUp, weekdayName, winsByDay } from '../../lib/planner';
import { useStore } from '../../store/useStore';
import { radius, space, useTheme } from '../../theme';

export default function WinsScreen() {
  const c = useTheme();
  const done = useStore(useShallow((s) => s.tasks.filter((t) => !!t.completedOn)));
  const actions = useTaskActions();
  const today = toLocalDate();
  const groups = winsByDay(done).slice(0, 30);
  const month = today.slice(0, 7);
  const showedUp = daysShowedUp(done, month);
  const counts = new Map<string, number>();
  for (const t of done) counts.set(t.completedOn!, (counts.get(t.completedOn!) ?? 0) + 1);
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(today, i - 6);
    return { d, n: counts.get(d) ?? 0 };
  });
  const max = Math.max(1, ...week.map((w) => w.n));
  const weekTotal = week.reduce((a, w) => a + w.n, 0);

  return (
    <Screen testID="wins-screen">
      <Txt variant="display" accessibilityRole="header">
        Wins
      </Txt>
      <Txt variant="body" muted style={{ marginTop: space.xs }}>
        No streaks to break here. Every day you did something counts.
      </Txt>

      <View style={styles.stats}>
        <View style={[styles.stat, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Txt variant="title" color={c.win}>
            {String(showedUp)}
          </Txt>
          <Txt variant="caption" muted>
            {showedUp === 1 ? 'day you showed up this month' : 'days you showed up this month'}
          </Txt>
        </View>
        <View style={[styles.stat, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Txt variant="title" color={c.accent}>
            {String(weekTotal)}
          </Txt>
          <Txt variant="caption" muted>
            {weekTotal === 1 ? 'thing done in the last 7 days' : 'things done in the last 7 days'}
          </Txt>
        </View>
      </View>

      <View
        style={[styles.chart, { backgroundColor: c.surface, borderColor: c.border }]}
        accessible
        accessibilityLabel={`Last 7 days: ${week.map((w) => `${weekdayName(w.d)} ${w.n}`).join(', ')}`}
      >
        {week.map((w) => (
          <View key={w.d} style={styles.barCol}>
            <View style={styles.barTrack}>
              <View
                style={{
                  height: `${Math.max(w.n ? 12 : 4, (w.n / max) * 100)}%`,
                  backgroundColor: w.n ? c.win : c.border,
                  borderRadius: 6,
                }}
              />
            </View>
            <Txt variant="caption" muted>
              {weekdayName(w.d).slice(0, 2)}
            </Txt>
          </View>
        ))}
      </View>

      {groups.length === 0 ? (
        <Empty
          icon="sparkles-outline"
          title="Your wins will show up here"
          body="Tick off anything, even something tiny."
        />
      ) : (
        groups.map((g) => (
          <Section
            key={g.day}
            title={friendlyDay(g.day, today)}
            right={
              <Txt variant="caption" muted>
                {String(g.items.length)}
              </Txt>
            }
          >
            {g.items.map((t) => (
              <TaskRow key={t.id} task={t} onToggle={actions.onToggle} onOpen={actions.onOpen} asWin />
            ))}
          </Section>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', gap: space.md, marginTop: space.xl },
  stat: { flex: 1, borderWidth: 1, borderRadius: radius.md, padding: space.lg },
  chart: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: radius.md,
    padding: space.lg,
    marginTop: space.md,
    height: 140,
    gap: space.sm,
  },
  barCol: { flex: 1, alignItems: 'center', gap: space.xs },
  barTrack: { flex: 1, width: '70%', justifyContent: 'flex-end' },
});
