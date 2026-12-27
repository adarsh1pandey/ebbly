import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Button } from '../../components/Button';
import { Chip } from '../../components/Chip';
import { Empty } from '../../components/Empty';
import { EnergyPicker } from '../../components/EnergyPicker';
import { Screen } from '../../components/Screen';
import { SheetHeader } from '../../components/SheetHeader';
import { Txt } from '../../components/Txt';
import { confirm } from '../../lib/confirm';
import { addDays, toLocalDate } from '../../lib/dates';
import { success } from '../../lib/haptics';
import type { Bucket, Repeat } from '../../lib/types';
import { useStore } from '../../store/useStore';
import { fonts, radius, space, useTheme } from '../../theme';

const SIZES: { label: string; value: number | null }[] = [
  { label: '5 min', value: 5 },
  { label: '15 min', value: 15 },
  { label: '30 min', value: 30 },
  { label: '1 hour', value: 60 },
  { label: 'Not sure', value: null },
];
const WHERE: { label: string; value: Bucket }[] = [
  { label: 'Inbox', value: 'inbox' },
  { label: 'Today', value: 'today' },
  { label: 'Later', value: 'later' },
];
const REPEATS: { label: string; value: Repeat }[] = [
  { label: 'Once', value: 'none' },
  { label: 'Every day', value: 'daily' },
  { label: 'Weekdays', value: 'weekdays' },
  { label: 'Every week', value: 'weekly' },
];

export default function TaskScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useTheme();
  const task = useStore((s) => s.tasks.find((t) => t.id === id));
  const update = useStore((s) => s.updateTask);
  const moveTo = useStore((s) => s.moveTo);
  const complete = useStore((s) => s.complete);
  const uncomplete = useStore((s) => s.uncomplete);
  const remove = useStore((s) => s.deleteTask);
  const breakDown = useStore((s) => s.breakDown);
  const [title, setTitle] = useState(task?.title ?? '');
  const [notes, setNotes] = useState(task?.notes ?? '');
  const [step, setStep] = useState('');

  if (!task) {
    return (
      <Screen>
        <SheetHeader title="Task" />
        <Empty icon="checkmark-done-outline" title="This task is gone" body="It may have been deleted." />
      </Screen>
    );
  }

  const done = !!task.completedAt;
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const inputStyle = [styles.input, { color: c.text, backgroundColor: c.surface, borderColor: c.border }];

  return (
    <Screen testID="task-screen">
      <SheetHeader title={done ? 'Done' : 'Task'} />
      <TextInput
        testID="task-title"
        value={title}
        onChangeText={(v) => {
          const next = v.replace(/\n/g, ' ');
          setTitle(next);
          // Saved as you type, so closing the sheet any way never loses an edit.
          if (next.trim()) update(task.id, { title: next });
        }}
        onEndEditing={() => update(task.id, { title })}
        onBlur={() => {
          update(task.id, { title });
          if (!title.trim()) setTitle(task.title);
        }}
        multiline
        submitBehavior="blurAndSubmit"
        returnKeyType="done"
        maxLength={500}
        accessibilityLabel="Task title"
        style={[styles.title, { color: c.text }]}
      />

      <Txt variant="label" muted style={styles.label}>
        Energy it takes
      </Txt>
      <EnergyPicker compact value={task.energy} onChange={(energy) => update(task.id, { energy })} />

      <Txt variant="label" muted style={styles.label}>
        Rough size
      </Txt>
      <View style={styles.row}>
        {SIZES.map((s) => (
          <Chip
            key={s.label}
            label={s.label}
            selected={task.minutes === s.value}
            onPress={() => update(task.id, { minutes: s.value })}
          />
        ))}
      </View>

      {!done ? (
        <>
          <Txt variant="label" muted style={styles.label}>
            Where it lives
          </Txt>
          <View style={styles.row}>
            {WHERE.map((w) => (
              <Chip
                key={w.value}
                testID={`move-${w.value}`}
                label={w.label}
                selected={task.bucket === w.value}
                onPress={() => moveTo(task.id, w.value)}
              />
            ))}
          </View>

          <Txt variant="label" muted style={styles.label}>
            Repeats
          </Txt>
          <View style={styles.row}>
            {REPEATS.map((r) => (
              <Chip
                key={r.value}
                testID={`repeat-${r.value}`}
                label={r.label}
                selected={task.repeat === r.value}
                onPress={() => update(task.id, { repeat: r.value })}
              />
            ))}
          </View>
        </>
      ) : null}

      <Txt variant="label" muted style={styles.label}>
        Notes
      </Txt>
      <TextInput
        testID="task-notes"
        value={notes}
        onChangeText={(v) => {
          setNotes(v);
          update(task.id, { notes: v.trim() ? v : undefined });
        }}
        onBlur={() => update(task.id, { notes: notes.trim() || undefined })}
        placeholder="Anything that helps future you"
        placeholderTextColor={c.textMuted}
        multiline
        maxLength={5000}
        accessibilityLabel="Notes"
        style={[...inputStyle, { minHeight: 88, textAlignVertical: 'top' }]}
      />

      {!done ? (
        <>
          <Txt variant="label" muted style={styles.label}>
            Feels too big?
          </Txt>
          <View style={styles.stepRow}>
            <TextInput
              testID="first-step"
              value={step}
              onChangeText={setStep}
              placeholder="What's the tiniest first step?"
              placeholderTextColor={c.textMuted}
              accessibilityLabel="Tiniest first step"
              style={[...inputStyle, { flex: 1 }]}
              maxLength={300}
            />
          </View>
          <Button
            testID="add-step"
            kind="soft"
            label="Add it to today"
            icon="footsteps-outline"
            disabled={!step.trim()}
            onPress={() => {
              breakDown(task.id, step);
              setStep('');
            }}
            style={{ marginTop: space.sm }}
          />
        </>
      ) : null}

      <View style={styles.actions}>
        {!done ? (
          <>
            <Button
              testID="focus"
              label="Start now"
              icon="play"
              onPress={() => router.replace({ pathname: '/focus/[id]', params: { id: task.id } })}
            />
            <Button
              testID="mark-done"
              kind="soft"
              label="Mark done"
              icon="checkmark"
              onPress={() => {
                success();
                complete(task.id);
                close();
              }}
            />
            <Button
              testID="did-yesterday"
              kind="ghost"
              label="I did this yesterday"
              icon="arrow-undo-outline"
              onPress={() => {
                success();
                complete(task.id, addDays(toLocalDate(), -1));
                close();
              }}
            />
          </>
        ) : (
          <Button
            testID="undo-done"
            kind="soft"
            label="Not done after all"
            icon="refresh"
            onPress={() => uncomplete(task.id)}
          />
        )}
        <Button
          testID="delete"
          kind="danger"
          label="Delete"
          icon="trash-outline"
          onPress={async () => {
            const ok = await confirm('Delete this task?', `“${task.title}” will be removed.`, 'Delete', true);
            if (ok) {
              close();
              remove(task.id);
            }
          }}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.display, fontSize: 26, lineHeight: 32, paddingVertical: space.sm },
  label: { marginTop: space.xl, marginBottom: space.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  input: {
    fontFamily: fonts.body,
    fontSize: 16,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: space.md,
    minHeight: 48,
  },
  stepRow: { flexDirection: 'row', gap: space.sm },
  actions: { marginTop: space.xxl, gap: space.sm },
});
