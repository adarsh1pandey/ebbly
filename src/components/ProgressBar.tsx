import { StyleSheet, View } from 'react-native';

import { useTheme } from '../theme';

export function ProgressBar({ value, color, height = 8 }: { value: number; color?: string; height?: number }) {
  const c = useTheme();
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View style={[styles.track, { height, borderRadius: height / 2, backgroundColor: c.surfaceAlt }]}>
      <View
        style={{
          width: `${pct * 100}%`,
          minWidth: pct > 0 ? height : 0,
          height: '100%',
          borderRadius: height / 2,
          backgroundColor: color ?? c.accent,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { width: '100%', overflow: 'hidden' },
});
