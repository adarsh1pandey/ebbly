import { Ionicons } from '@expo/vector-icons';
import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { tap } from '../lib/haptics';
import type { Bucket } from '../lib/types';
import { useStore } from '../store/useStore';
import { fonts, radius, space, useTheme } from '../theme';
import { useReveal } from './Screen';
import { Txt } from './Txt';

export function QuickAdd({ bucket = 'inbox', placeholder }: { bucket?: Bucket; placeholder?: string }) {
  const c = useTheme();
  const quickAdd = useStore((s) => s.quickAdd);
  const [text, setText] = useState('');
  const [added, setAdded] = useState<string | null>(null);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const reveal = useReveal();

  const submit = () => {
    const t = quickAdd(text, bucket);
    if (t) {
      tap();
      setText('');
      setAdded(t.title);
    }
  };

  return (
    <View>
      <View style={[styles.wrap, { backgroundColor: c.surface, borderColor: c.border }]}>
        <Ionicons name="add" size={22} color={c.accent} />
        <TextInput
          testID="quick-add"
          ref={input}
          onFocus={() => reveal(input.current as unknown as Parameters<typeof reveal>[0])}
          value={text}
          onChangeText={(v) => {
            setText(v);
            if (added) setAdded(null);
          }}
          onSubmitEditing={submit}
          submitBehavior="submit"
          returnKeyType="done"
          placeholder={placeholder ?? 'Get it out of your head…'}
          placeholderTextColor={c.textMuted}
          accessibilityLabel="Add a task"
          accessibilityHint="Type a task and press done. Add !low, 15m or #today to tag it."
          style={[styles.input, { color: c.text }]}
          maxLength={500}
        />
        {text.trim() ? (
          <Pressable
            testID="quick-add-submit"
            accessibilityRole="button"
            accessibilityLabel="Save task"
            onPress={submit}
            hitSlop={10}
            style={[styles.send, { backgroundColor: c.accent }]}
          >
            <Ionicons name="arrow-up" size={18} color={c.onAccent} />
          </Pressable>
        ) : null}
      </View>
      <Txt variant="caption" muted style={styles.hint} accessibilityLiveRegion="polite">
        {added ? `Added “${added}”` : 'Tip: add !low, 15m or #today to sort as you type'}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.lg,
    borderWidth: 1,
    paddingLeft: space.lg,
    paddingRight: space.sm,
    minHeight: 56,
    gap: space.sm,
  },
  input: { flex: 1, fontFamily: fonts.body, fontSize: 16, paddingVertical: space.md },
  send: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  hint: { marginTop: space.xs, marginLeft: space.lg },
});
