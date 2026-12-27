import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { Empty } from '../../components/Empty';
import { Plant } from '../../components/Plant';
import { ProgressBar } from '../../components/ProgressBar';
import { Screen } from '../../components/Screen';
import { Section } from '../../components/Section';
import { TaskRow } from '../../components/TaskRow';
import { Txt } from '../../components/Txt';
import { useProgress, useTaskActions } from '../../hooks';
import { addDays, friendlyDay, toLocalDate } from '../../lib/dates';
import { daysShowedUp, weekdayName, winsByDay } from '../../lib/planner';
import { goalDays, KEEPSAKES } from '../../lib/progress';
import { useStore } from '../../store/useStore';
import { radius, space, useTheme } from '../../theme';

export default function WinsScreen() {
  const c = useTheme();
  const done = useStore(useShallow((s) => s.tasks.filter((t) => !!t.completedOn)));
  const found = useStore((s) => s.progress.found);
  const celebrations = useStore((s) => s.settings.celebrations);
  const actions = useTaskActions();
  const { level, rhythm, best, goal } = useProgress();
  const fullCups = goalDays(done, goal);
  const foundCount = KEEPSAKES.filter((k) => found[k.id]).length;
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
        Rest days are built in. Nothing here ever turns red.
      </Txt>

      {celebrations ? (
        <Pressable
          testID="garden-card"
          accessibilityRole="button"
          accessibilityLabel={`Level ${level.level}, ${level.name}. ${
            level.span ? `${level.span - level.into} drops to ${level.nextName}.` : ''
          } Opens your plant's path`}
          onPress={() => router.push('/garden')}
          style={({ pressed }) => [
            styles.garden,
            { backgroundColor: c.surface, borderColor: c.border, opacity: pressed ? 0.92 : 1 },
          ]}
        >
          <View style={[styles.plantBox, { backgroundColor: c.accentSoft }]}>
            <Plant level={level.level} size={104} />
          </View>
          <View style={{ flex: 1, gap: space.xs }}>
            <Txt variant="caption" muted>{`Level ${level.level}`}</Txt>
            <Txt variant="title" numberOfLines={1}>
              {level.name}
            </Txt>
            <ProgressBar value={level.progress} color={c.energy.medium} />
            <Txt variant="caption" muted>
              {level.span ? `${level.span - level.into} drops to ${level.nextName}` : 'Fully grown'}
            </Txt>
            <View style={styles.link}>
              <Txt variant="caption" color={c.accent}>
                See the path
              </Txt>
              <Ionicons name="chevron-forward" size={14} color={c.accent} />
            </View>
          </View>
        </Pressable>
      ) : null}

      <View style={styles.stats}>
        <View style={[styles.stat, { backgroundColor: c.surface, borderColor: c.border }]} testID="rhythm-card">
          <Txt variant="title" color={c.win}>
            {String(rhythm.days)}
          </Txt>
          <Txt variant="caption" muted>
            {rhythm.days === 0
              ? 'day rhythm. It starts with one small win.'
              : `${rhythm.days === 1 ? 'day' : 'day'} rhythm${rhythm.rests ? `, with ${rhythm.rests} rest ${rhythm.rests === 1 ? 'day' : 'days'}` : ''}${best > rhythm.days ? `. Longest ${best}` : ''}`}
          </Txt>
        </View>
        <View style={[styles.stat, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Txt variant="title" color={c.accent}>
            {String(showedUp)}
          </Txt>
          <Txt variant="caption" muted>
            {showedUp === 1 ? 'day you showed up this month' : 'days you showed up this month'}
          </Txt>
        </View>
      </View>
      <View style={[styles.stats, { marginTop: space.md }]}>
        <View style={[styles.stat, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Txt variant="title" color={c.energy.low}>
            {String(weekTotal)}
          </Txt>
          <Txt variant="caption" muted>
            {weekTotal === 1 ? 'thing done in the last 7 days' : 'things done in the last 7 days'}
          </Txt>
        </View>
        <View style={[styles.stat, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Txt variant="title" color={c.energy.high}>
            {String(fullCups)}
          </Txt>
          <Txt variant="caption" muted>
            {`${fullCups === 1 ? 'day' : 'days'} you reached your goal of ${goal}`}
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

      {celebrations ? (
        <Section
          title="Keepsakes"
          right={
            <Txt variant="caption" muted>
              {`${foundCount} of ${KEEPSAKES.length}`}
            </Txt>
          }
        >
          <View style={styles.keepsakes} testID="keepsakes">
            {KEEPSAKES.map((k) => {
              const on = !!found[k.id];
              return (
                <View
                  key={k.id}
                  accessible
                  accessibilityLabel={on ? `${k.title}, found. ${k.hint}` : `Not found yet. ${k.hint}`}
                  style={[
                    styles.keep,
                    { backgroundColor: on ? c.energySoft.high : c.surface, borderColor: on ? c.win : c.border },
                  ]}
                >
                  <Ionicons
                    name={(on ? k.icon : `${k.icon}-outline`) as keyof typeof Ionicons.glyphMap}
                    size={22}
                    color={on ? c.win : c.textMuted}
                    style={{ opacity: on ? 1 : 0.55 }}
                  />
                  <Txt variant="caption" numberOfLines={3} style={styles.keepTitle} color={on ? c.text : c.textMuted}>
                    {on ? k.title : k.hint}
                  </Txt>
                </View>
              );
            })}
          </View>
        </Section>
      ) : null}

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
  garden: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: space.lg,
    marginTop: space.xl,
  },
  plantBox: {
    width: 116,
    height: 116,
    borderRadius: 58,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 6,
  },
  link: { flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 2 },
  keepsakes: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  keep: {
    width: '31.5%',
    flexGrow: 1,
    minHeight: 92,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: space.sm,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs,
  },
  keepTitle: { textAlign: 'center', fontSize: 12, lineHeight: 16 },
  stats: { flexDirection: 'row', gap: space.md, marginTop: space.lg },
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
