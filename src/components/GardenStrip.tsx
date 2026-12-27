import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { useProgress } from '../hooks';
import { radius, space, useTheme } from '../theme';
import { GoalDots } from './GoalDots';
import { Plant } from './Plant';
import { ProgressBar } from './ProgressBar';
import { Txt } from './Txt';

/** A small look at the plant and today's goal at the top of Now. Tapping opens Wins. */
export function GardenStrip() {
  const c = useTheme();
  const { level, doneToday, goal, rhythm } = useProgress();
  const full = doneToday >= goal;
  const line = full
    ? doneToday > goal
      ? `${doneToday} done today. Your cup is overflowing.`
      : 'Daily goal reached. Anything more is a bonus.'
    : doneToday === 0
      ? `One small thing waters your ${level.name.toLowerCase()}.`
      : `${doneToday} of ${goal} small wins today`;
  return (
    <Pressable
      testID="garden-strip"
      accessibilityRole="button"
      accessibilityLabel={`Level ${level.level}, ${level.name}. ${doneToday} of ${goal} small wins today. ${
        rhythm.days ? `${rhythm.days} day rhythm.` : ''
      } Opens Wins`}
      onPress={() => router.navigate('/wins')}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: c.surface, borderColor: c.border, opacity: pressed ? 0.9 : 1 },
      ]}
    >
      <View style={[styles.plantBox, { backgroundColor: c.accentSoft }]}>
        <Plant level={level.level} size={60} />
      </View>
      <View style={styles.body}>
        <View style={styles.top}>
          <Txt variant="label" numberOfLines={1} style={{ flexShrink: 1 }}>
            {`Level ${level.level} · ${level.name}`}
          </Txt>
          {rhythm.days >= 2 ? (
            <View style={[styles.pill, { backgroundColor: c.energySoft.high }]}>
              <Ionicons name="pulse" size={12} color={c.win} />
              <Txt variant="caption" color={c.win} style={styles.pillText}>
                {`${rhythm.days}-day rhythm`}
              </Txt>
            </View>
          ) : null}
        </View>
        <ProgressBar value={level.progress} color={c.energy.medium} height={6} />
        <View style={styles.goal}>
          <GoalDots done={doneToday} goal={goal} size={14} />
        </View>
        <Txt variant="caption" muted numberOfLines={2}>
          {line}
        </Txt>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: space.md,
    marginTop: space.lg,
  },
  plantBox: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 4,
  },
  body: { flex: 1, gap: 6 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  pillText: { fontSize: 12, lineHeight: 16 },
  goal: { marginTop: 2 },
});
