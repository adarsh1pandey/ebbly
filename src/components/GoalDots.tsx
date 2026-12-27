import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '../theme';

/** Today's small wins against the daily goal. Extra wins add extra dots instead of "over 100%". */
export function GoalDots({ done, goal, size = 14 }: { done: number; goal: number; size?: number }) {
  const c = useTheme();
  const count = Math.max(goal, Math.min(done, goal + 4));
  return (
    <View style={styles.row}>
      {Array.from({ length: count }, (_, i) => {
        const on = i < done;
        return (
          <View
            key={i}
            style={[
              styles.dot,
              {
                width: size,
                height: size,
                borderRadius: size / 2,
                borderColor: on ? c.win : c.border,
                backgroundColor: on ? c.win : 'transparent',
                opacity: i >= goal ? 0.75 : 1,
              },
            ]}
          >
            {on ? <Ionicons name="checkmark" size={size - 4} color={c.onAccent} /> : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 5, flexWrap: 'wrap' },
  dot: { borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});
