import { createContext, useCallback, useContext, useMemo, useRef, type ComponentRef, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { space, useTheme } from '../theme';

/** Anything that can say where it is inside the screen (any native view, like a text box). */
type Revealable = {
  measureLayout?: (relativeTo: never, onSuccess: (x: number, y: number) => void, onFail?: () => void) => void;
} | null;

/** Lets a text box ask the screen to scroll it into view above the keyboard. */
const RevealContext = createContext<(node: Revealable) => void>(() => {});
export const useReveal = () => useContext(RevealContext);

export function Screen({ children, testID }: { children: ReactNode; testID?: string }) {
  const c = useTheme();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const content = useRef<ComponentRef<typeof View>>(null);

  const reveal = useCallback((node: Revealable) => {
    // Wait for the keyboard to open, then bring the box near the top of what's left.
    setTimeout(() => {
      const inner = content.current;
      if (!node?.measureLayout || !inner) return;
      try {
        node.measureLayout(
          inner as never,
          (_x: number, y: number) => scroll.current?.scrollTo({ y: Math.max(0, y - 140), animated: true }),
          () => {},
        );
      } catch {
        // Measuring can fail while a screen is closing; nothing to do then.
      }
    }, 280);
  }, []);
  const value = useMemo(() => reveal, [reveal]);

  return (
    <SafeAreaView edges={['top']} style={[styles.flex, { backgroundColor: c.bg }]}>
      {/* Newer Android draws the app behind the keyboard, so pad for it on both platforms. */}
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
        <RevealContext.Provider value={value}>
          <ScrollView
            ref={scroll}
            testID={testID}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          >
            <View ref={content} collapsable={false}>
              {children}
            </View>
          </ScrollView>
        </RevealContext.Provider>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: space.xl, paddingBottom: 64, maxWidth: 680, width: '100%', alignSelf: 'center' },
});
