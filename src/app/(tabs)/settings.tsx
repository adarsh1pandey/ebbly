import Constants from 'expo-constants';
import { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';

import { Button } from '../../components/Button';
import { Chip } from '../../components/Chip';
import { Screen } from '../../components/Screen';
import { Section } from '../../components/Section';
import { Txt } from '../../components/Txt';
import { exportBackup, pickBackup } from '../../lib/backupIO';
import { confirm, inform } from '../../lib/confirm';
import { disableNudge, enableNudge } from '../../lib/nudge';
import { useStore } from '../../store/useStore';
import { radius, space, useTheme } from '../../theme';

const NUDGE_TIMES = [
  { label: '8:00', h: 8, m: 0 },
  { label: '9:00', h: 9, m: 0 },
  { label: '12:30', h: 12, m: 30 },
  { label: '18:00', h: 18, m: 0 },
];

export default function SettingsScreen() {
  const c = useTheme();
  const settings = useStore((s) => s.settings);
  const update = useStore((s) => s.updateSettings);
  const [busy, setBusy] = useState(false);

  const setNudge = async (on: boolean, h = settings.nudgeHour, m = settings.nudgeMinute) => {
    if (!on) {
      await disableNudge();
      update({ nudgeEnabled: false });
      return;
    }
    const ok = await enableNudge(h, m).catch(() => false);
    update({ nudgeEnabled: ok, nudgeHour: h, nudgeMinute: m });
    if (!ok)
      inform('Notifications are off', 'Turn on notifications for Ebbly in your phone settings to get the daily nudge.');
  };

  const doExport = async () => {
    setBusy(true);
    try {
      const { tasks, settings: s, progress } = useStore.getState();
      await exportBackup(tasks, s, progress);
    } catch (e) {
      inform('Backup didn’t save', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const doImport = async () => {
    setBusy(true);
    try {
      const backup = await pickBackup();
      if (!backup) return;
      const ok = await confirm(
        'Replace your tasks?',
        `This backup has ${backup.tasks.length} tasks. Your current tasks on this phone will be replaced.`,
        'Replace',
        true,
      );
      if (ok) {
        useStore.getState().replaceAll(backup.tasks, backup.progress);
        useStore.getState().syncKeepsakes();
        inform('Restored', `${backup.tasks.length} tasks are back.`);
      }
    } catch (e) {
      inform('Couldn’t restore', e instanceof Error ? e.message : 'Please try another file.');
    } finally {
      setBusy(false);
    }
  };

  const doReset = async () => {
    const ok = await confirm(
      'Delete everything?',
      'All tasks and wins on this phone will be deleted. This can’t be undone.',
      'Delete',
      true,
    );
    if (ok) {
      await disableNudge().catch(() => {});
      useStore.getState().resetAll();
    }
  };

  return (
    <Screen testID="settings-screen">
      <Txt variant="display" accessibilityRole="header">
        You
      </Txt>

      <View style={[styles.card, { backgroundColor: c.accentSoft, marginTop: space.lg }]}>
        <Txt variant="heading">Private by design</Txt>
        <Txt variant="body" muted>
          Everything stays on this phone. No account, no ads, no tracking.
        </Txt>
      </View>

      <Section title="Look">
        <View style={styles.row}>
          {(['system', 'light', 'dark'] as const).map((t) => (
            <Chip
              key={t}
              testID={`theme-${t}`}
              label={t === 'system' ? 'Match phone' : t === 'light' ? 'Light' : 'Dark'}
              selected={settings.theme === t}
              onPress={() => update({ theme: t })}
            />
          ))}
        </View>
      </Section>

      <Section title="Daily goal">
        <Txt variant="caption" muted style={{ marginBottom: space.sm }}>
          How many small wins make a full day for you. An aim, never a rule.
        </Txt>
        <View style={styles.row}>
          {[1, 3, 5].map((n) => (
            <Chip
              key={n}
              testID={`goal-${n}`}
              label={n === 1 ? '1 thing' : `${n} things`}
              selected={settings.dailyGoal === n}
              onPress={() => update({ dailyGoal: n })}
            />
          ))}
        </View>
      </Section>

      <Section
        title="Plant and keepsakes"
        right={
          <Switch
            testID="celebrations-switch"
            accessibilityLabel="Plant and keepsakes"
            value={settings.celebrations}
            onValueChange={(v) => update({ celebrations: v })}
            trackColor={{ true: c.accent, false: c.border }}
          />
        }
      >
        <Txt variant="caption" muted>
          A plant that grows as you finish things, keepsakes for small moments and a little celebration now and then.
          Turn it off for a plain list.
        </Txt>
      </Section>

      <Section title="Today's comfortable size">
        <Txt variant="caption" muted style={{ marginBottom: space.sm }}>
          A soft limit. You can always add more; Ebbly just says so kindly.
        </Txt>
        <View style={styles.row}>
          {[3, 5, 7].map((n) => (
            <Chip
              key={n}
              testID={`limit-${n}`}
              label={`${n} things`}
              selected={settings.todayLimit === n}
              onPress={() => update({ todayLimit: n })}
            />
          ))}
        </View>
      </Section>

      <Section
        title="Daily gentle nudge"
        right={
          <Switch
            testID="nudge-switch"
            accessibilityLabel="Daily gentle nudge"
            value={settings.nudgeEnabled}
            onValueChange={(v) => setNudge(v)}
            trackColor={{ true: c.accent, false: c.border }}
          />
        }
      >
        <Txt variant="caption" muted style={{ marginBottom: space.sm }}>
          One kind reminder a day. It never counts what&apos;s left undone.
        </Txt>
        {settings.nudgeEnabled ? (
          <View style={styles.row}>
            {NUDGE_TIMES.map((t) => (
              <Chip
                key={t.label}
                label={t.label}
                selected={settings.nudgeHour === t.h && settings.nudgeMinute === t.m}
                onPress={() => setNudge(true, t.h, t.m)}
              />
            ))}
          </View>
        ) : null}
      </Section>

      <Section title="Your data">
        <View style={{ gap: space.sm }}>
          <Button
            testID="export"
            label="Save a backup"
            icon="download-outline"
            kind="soft"
            onPress={doExport}
            disabled={busy}
          />
          <Button
            testID="import"
            label="Restore from a backup"
            icon="cloud-upload-outline"
            kind="ghost"
            onPress={doImport}
            disabled={busy}
          />
          <Button
            testID="reset"
            label="Delete everything"
            icon="trash-outline"
            kind="danger"
            onPress={doReset}
            disabled={busy}
          />
        </View>
      </Section>

      <Txt variant="caption" muted style={{ marginTop: space.xxl, textAlign: 'center' }}>
        {`Ebbly ${Constants.expoConfig?.version ?? ''} · Made for real, uneven days`}
      </Txt>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.md, padding: space.lg, gap: space.xs },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
