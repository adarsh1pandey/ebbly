import { StyleSheet, View } from 'react-native';

import { Plant } from '../components/Plant';
import { Screen } from '../components/Screen';
import { SheetHeader } from '../components/SheetHeader';
import { Txt } from '../components/Txt';
import { useProgress } from '../hooks';
import { levelFor, STAGE_DROPS } from '../lib/progress';
import { radius, space, useTheme } from '../theme';

/** Every stage of the plant, so there is always something gentle to look forward to. */
export default function GardenPath() {
  const c = useTheme();
  const { level } = useProgress();
  return (
    <Screen testID="garden-screen">
      <SheetHeader title="Your plant" />
      <Txt variant="display" accessibilityRole="header">
        {level.name}
      </Txt>
      <Txt variant="body" muted style={{ marginTop: space.xs }}>
        {`You've collected ${level.drops} ${level.drops === 1 ? 'drop' : 'drops'}. Here's how your plant grows.`}
      </Txt>

      <View style={[styles.how, { backgroundColor: c.accentSoft }]}>
        <Txt variant="heading">How drops work</Txt>
        <Txt variant="body" muted>
          Every task you finish gives 2 drops, whatever its energy. Charged tasks give 1 more, and finishing with the
          focus timer gives 1 more. Your plant never wilts, even if you take a break.
        </Txt>
      </View>

      <View style={styles.grid}>
        {STAGE_DROPS.map((need, i) => {
          const stage = levelFor(need);
          const reached = level.level >= stage.level;
          const current = level.level === stage.level;
          return (
            <View
              key={stage.level}
              testID={`stage-${stage.level}`}
              accessible
              accessibilityLabel={`Level ${stage.level}, ${stage.name}. ${reached ? 'Reached' : `At ${need} drops`}`}
              style={[
                styles.cell,
                {
                  backgroundColor: current ? c.accentSoft : c.surface,
                  borderColor: current ? c.accent : c.border,
                  opacity: reached ? 1 : 0.5,
                },
              ]}
            >
              <Plant level={stage.level} size={76} />
              <Txt variant="label" numberOfLines={1} style={styles.center}>
                {stage.name}
              </Txt>
              <Txt variant="caption" muted style={styles.center}>
                {current ? 'You are here' : reached ? `Level ${i + 1}` : `${need} drops`}
              </Txt>
            </View>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  how: { borderRadius: radius.md, padding: space.lg, gap: space.xs, marginTop: space.xl },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.xl },
  cell: {
    width: '31.5%',
    flexGrow: 1,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingVertical: space.md,
    paddingHorizontal: space.xs,
    alignItems: 'center',
    gap: 2,
  },
  center: { textAlign: 'center' },
});
