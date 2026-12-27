import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { tap } from '../lib/haptics';
import { fonts, radius, space, useTheme } from '../theme';
import { Txt } from './Txt';

interface Props {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'soft' | 'ghost' | 'danger';
  icon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  style?: ViewStyle;
  accessibilityHint?: string;
  testID?: string;
}

export function Button({ label, onPress, kind = 'primary', icon, disabled, style, accessibilityHint, testID }: Props) {
  const c = useTheme();
  const bg = kind === 'primary' ? c.accent : kind === 'soft' ? c.accentSoft : 'transparent';
  const fg =
    kind === 'primary'
      ? c.onAccent
      : kind === 'danger'
        ? c.danger
        : c.scheme === 'dark' && kind === 'soft'
          ? c.accent
          : c.accent;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 },
        kind === 'ghost' || kind === 'danger' ? { borderWidth: 1, borderColor: c.border } : null,
        style,
      ]}
    >
      <View style={styles.row}>
        {icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
        <Txt
          variant="label"
          color={fg}
          numberOfLines={1}
          style={{ fontFamily: fonts.semibold, fontSize: 15, flexShrink: 1 }}
        >
          {label}
        </Txt>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 52,
    borderRadius: radius.pill,
    paddingHorizontal: space.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, maxWidth: '100%' },
});
