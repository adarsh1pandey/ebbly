import type { ErrorBoundaryProps } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from './Button';
import { Txt } from './Txt';

/** Shown instead of a blank screen if a screen crashes. The person's data is never touched. */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <View style={styles.wrap}>
      <Txt variant="title">Something slipped.</Txt>
      <Txt variant="body" muted style={{ textAlign: 'center' }}>
        Your tasks are safe on this phone. Try that again.
      </Txt>
      <Button label="Try again" onPress={retry} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16, backgroundColor: '#F6F1EA' },
});
