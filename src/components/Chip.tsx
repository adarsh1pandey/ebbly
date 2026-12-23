import { Pressable, StyleSheet } from 'react-native';

import { tap } from '../lib/haptics';
import { radius, space, useTheme } from '../theme';
import { Txt } from './Txt';

export function Chip({
  label,
  selected,
  onPress,
  tint,
  tintSoft,
  testID,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
  tint?: string;
  tintSoft?: string;
  testID?: string;
}) {
  const c = useTheme();
  const on = tint ?? c.accent;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="radio"
      accessibilityState={{ selected: !!selected }}
      accessibilityLabel={label}
      onPress={() => {
        tap();
        onPress();
      }}
      hitSlop={4}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? (tintSoft ?? c.accentSoft) : c.surface,
          borderColor: selected ? on : c.border,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      <Txt variant="label" color={selected ? c.text : c.textMuted}>
        {label}
      </Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 40,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
