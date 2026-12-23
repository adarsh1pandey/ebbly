import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { space } from '../theme';
import { Txt } from './Txt';

export function Section({ title, right, children }: { title: string; right?: ReactNode; children: ReactNode }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <Txt variant="heading" accessibilityRole="header">
          {title}
        </Txt>
        {right}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: space.xl },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.md },
});
