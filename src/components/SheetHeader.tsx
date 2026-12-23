import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { space, useTheme } from '../theme';
import { Txt } from './Txt';

export function SheetHeader({ title }: { title: string }) {
  const c = useTheme();
  return (
    <View style={styles.row}>
      <Txt variant="label" muted accessibilityRole="header">
        {title}
      </Txt>
      <Pressable
        testID="close"
        accessibilityRole="button"
        accessibilityLabel="Close"
        hitSlop={12}
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        style={[styles.close, { backgroundColor: c.surfaceAlt }]}
      >
        <Ionicons name="close" size={20} color={c.text} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: space.md },
  close: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});
