import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { tap } from '../lib/haptics';
import { ENERGY_LABEL, type Energy } from '../lib/types';
import { radius, space, useTheme } from '../theme';
import { Txt } from './Txt';

const META: Record<Energy, { icon: keyof typeof Ionicons.glyphMap; hint: string }> = {
  low: { icon: 'moon-outline', hint: 'Running low' },
  medium: { icon: 'water-outline', hint: 'Doing okay' },
  high: { icon: 'sunny-outline', hint: 'Ready to go' },
};

export const ENERGY_ICON = (e: Energy) => META[e].icon;

export function EnergyPicker({
  value,
  onChange,
  compact,
}: {
  value: Energy;
  onChange: (e: Energy) => void;
  compact?: boolean;
}) {
  const c = useTheme();
  const { width } = useWindowDimensions();
  // On narrow phones the hint under each choice would wrap, so use the one-line layout.
  const small = compact || width < 370;
  return (
    <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="Energy">
      {(['low', 'medium', 'high'] as Energy[]).map((e) => {
        const selected = value === e;
        return (
          <Pressable
            key={e}
            testID={`energy-${e}`}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={`${ENERGY_LABEL[e]} energy, ${META[e].hint}`}
            onPress={() => {
              tap();
              onChange(e);
            }}
            style={({ pressed }) => [
              styles.card,
              small && styles.small,
              {
                backgroundColor: selected ? c.energySoft[e] : c.surface,
                borderColor: selected ? c.energy[e] : c.border,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Ionicons name={META[e].icon} size={small ? 18 : 22} color={c.energy[e]} />
            <Txt variant="label" style={{ marginTop: small ? 0 : space.xs }}>
              {ENERGY_LABEL[e]}
            </Txt>
            {!small ? (
              <Txt variant="caption" muted>
                {META[e].hint}
              </Txt>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.sm },
  card: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: radius.md,
    paddingVertical: space.md,
    paddingHorizontal: space.sm,
    alignItems: 'center',
    minHeight: 48,
  },
  small: { flexDirection: 'row', gap: space.xs, justifyContent: 'center', paddingVertical: space.sm },
});
