import { act } from '@testing-library/react-native';

import { toLocalDate, addDays } from '../src/lib/dates';
import { EMPTY_PROGRESS } from '../src/lib/progress';
import { DEFAULT_SETTINGS, useStore } from '../src/store/useStore';

const reset = () =>
  useStore.setState({
    tasks: [],
    settings: { ...DEFAULT_SETTINGS, hasOnboarded: true },
    pendingFreshStart: [],
    progress: EMPTY_PROGRESS,
    toast: null,
    celebration: null,
  });

describe('store', () => {
  beforeEach(reset);

  it('quick-adds with tags and ignores empty input', () => {
    const s = useStore.getState();
    expect(s.quickAdd('   ')).toBeNull();
    expect(s.quickAdd('!low 5m')).toBeNull();
    const t = s.quickAdd('Reply to landlord !low 10m #today')!;
    expect(t).toMatchObject({
      title: 'Reply to landlord',
      energy: 'low',
      minutes: 10,
      bucket: 'today',
      plannedFor: toLocalDate(),
    });
    expect(useStore.getState().tasks).toHaveLength(1);
  });

  it('uses the screen’s list when no tag is typed', () => {
    const t = useStore.getState().quickAdd('Plan trip', 'later')!;
    expect(t.bucket).toBe('later');
    expect(t.plannedFor).toBeUndefined();
  });

  it('moves, completes, uncompletes and deletes', () => {
    const t = useStore.getState().addTask({ title: 'Call bank' })!;
    act(() => useStore.getState().moveTo(t.id, 'today'));
    expect(useStore.getState().tasks[0]).toMatchObject({ bucket: 'today', plannedFor: toLocalDate() });
    act(() => useStore.getState().complete(t.id));
    expect(useStore.getState().tasks[0].completedOn).toBe(toLocalDate());
    act(() => useStore.getState().uncomplete(t.id));
    expect(useStore.getState().tasks[0].completedAt).toBeUndefined();
    act(() => useStore.getState().deleteTask(t.id));
    expect(useStore.getState().tasks).toHaveLength(0);
  });

  it('keeps the old title when an edit would blank it', () => {
    const t = useStore.getState().addTask({ title: 'Keep me' })!;
    useStore.getState().updateTask(t.id, { title: '   ' });
    expect(useStore.getState().tasks[0].title).toBe('Keep me');
  });

  it('schedules a task for today when it becomes repeating', () => {
    const t = useStore.getState().addTask({ title: 'Stretch', bucket: 'inbox' })!;
    useStore.getState().updateTask(t.id, { repeat: 'daily' });
    expect(useStore.getState().tasks[0]).toMatchObject({ repeat: 'daily', bucket: 'today', plannedFor: toLocalDate() });
  });

  it('breaks a task down into a tiny first step for today', () => {
    const t = useStore.getState().addTask({ title: 'Do taxes', energy: 'high' })!;
    const step = useStore.getState().breakDown(t.id, 'Find last year’s forms')!;
    expect(step).toMatchObject({ bucket: 'today', energy: 'low', minutes: 5, notes: 'First step of: Do taxes' });
    expect(useStore.getState().breakDown(t.id, '  ')).toBeNull();
    expect(useStore.getState().breakDown('missing', 'x')).toBeNull();
  });

  it('runs a fresh start once per day and offers rolled tasks back', () => {
    const yesterday = addDays(toLocalDate(), -1);
    useStore.setState({
      tasks: [
        {
          id: 'a',
          title: 'Old',
          energy: 'medium',
          minutes: 15,
          bucket: 'today',
          plannedFor: yesterday,
          repeat: 'none',
          createdAt: new Date().toISOString(),
        },
      ],
    });
    expect(useStore.getState().runFreshStart()).toBe(1);
    expect(useStore.getState().pendingFreshStart).toEqual(['a']);
    expect(useStore.getState().runFreshStart()).toBe(0);
    expect(useStore.getState().pendingFreshStart).toEqual(['a']);
    useStore.getState().acceptFreshStart(['a']);
    expect(useStore.getState().pendingFreshStart).toEqual([]);
    expect(useStore.getState().tasks[0]).toMatchObject({
      bucket: 'today',
      plannedFor: toLocalDate(),
      rolledOver: false,
    });
  });

  it('can start fresh without bringing anything back', () => {
    useStore.setState({ pendingFreshStart: ['x'] });
    useStore.getState().acceptFreshStart([]);
    expect(useStore.getState().pendingFreshStart).toEqual([]);
  });

  it('resets everything but stays onboarded', () => {
    useStore.getState().addTask({ title: 'x' });
    useStore.getState().updateSettings({ theme: 'dark' });
    useStore.getState().resetAll();
    const s = useStore.getState();
    expect(s.tasks).toEqual([]);
    expect(s.settings).toEqual({ ...DEFAULT_SETTINGS, hasOnboarded: true });
  });

  it('caps very long titles', () => {
    const t = useStore.getState().addTask({ title: 'a'.repeat(900) })!;
    expect(t.title).toHaveLength(500);
  });

  it('marks a broken-off first step so finishing it can be noticed', () => {
    const t = useStore.getState().addTask({ title: 'Do taxes' })!;
    const step = useStore.getState().breakDown(t.id, 'Find the forms')!;
    expect(step.isStep).toBe(true);
    expect(useStore.getState().tasks.find((x) => x.id === step.id)?.isStep).toBe(true);
  });

  it('brings a repeating task back to today when moved to Today', () => {
    const t = useStore.getState().addTask({ title: 'Stretch' })!;
    useStore.getState().updateTask(t.id, { repeat: 'weekly', plannedFor: addDays(toLocalDate(), 4), bucket: 'later' });
    useStore.getState().moveTo(t.id, 'today');
    expect(useStore.getState().tasks[0]).toMatchObject({ bucket: 'today', plannedFor: toLocalDate() });
  });
});

describe('gentle progress', () => {
  beforeEach(reset);

  it('shows a toast with drops, celebrates the first win and finds the keepsake once', () => {
    const t = useStore.getState().addTask({ title: 'Water plants', energy: 'low', bucket: 'today' })!;
    useStore.getState().complete(t.id);
    const s = useStore.getState();
    expect(s.toast?.message).toMatch(/^\+2 drops\./);
    expect(s.toast?.undo?.kind).toBe('complete');
    expect(s.celebration?.keepsakes).toEqual(expect.arrayContaining(['first-win', 'gentle-win']));
    expect(s.progress.found['first-win']).toBe(toLocalDate());
    useStore.getState().dismissCelebration();
    const t2 = useStore.getState().addTask({ title: 'Another', energy: 'low', bucket: 'today' })!;
    useStore.getState().complete(t2.id);
    // Second win: sprout level (4 drops) but no repeated keepsakes.
    expect(useStore.getState().celebration?.keepsakes ?? []).not.toContain('first-win');
    expect(useStore.getState().celebration?.levelUp).toMatchObject({ from: 1, to: 2, name: 'Sprout' });
  });

  it('says so when the daily goal is reached', () => {
    useStore.getState().updateSettings({ dailyGoal: 1 });
    const t = useStore.getState().addTask({ title: 'One thing', bucket: 'today' })!;
    useStore.getState().complete(t.id);
    expect(useStore.getState().toast?.message).toMatch(/Daily goal reached/);
  });

  it('records the focus timer and gives an extra drop', () => {
    const t = useStore.getState().addTask({ title: 'Write', bucket: 'today' })!;
    useStore.getState().complete(t.id, undefined, { focused: true });
    expect(useStore.getState().tasks[0].focused).toBe(true);
    expect(useStore.getState().toast?.message).toMatch(/^\+3 drops/);
    expect(useStore.getState().progress.found['in-the-flow']).toBeTruthy();
  });

  it('undo puts a finished task back', () => {
    const t = useStore.getState().addTask({ title: 'Call', bucket: 'today' })!;
    useStore.getState().complete(t.id);
    useStore.getState().undo();
    const s = useStore.getState();
    expect(s.tasks).toHaveLength(1);
    expect(s.tasks[0].completedAt).toBeUndefined();
    expect(s.toast).toBeNull();
    expect(s.celebration).toBeNull();
  });

  it('undo after finishing a repeating task leaves no duplicate and steps the series back', () => {
    const t = useStore.getState().addTask({ title: 'Stretch', bucket: 'today' })!;
    useStore.getState().updateTask(t.id, { repeat: 'daily' });
    useStore.getState().complete(t.id);
    expect(useStore.getState().tasks).toHaveLength(2);
    useStore.getState().undo();
    const s = useStore.getState();
    expect(s.tasks).toHaveLength(1);
    expect(s.tasks[0]).toMatchObject({ id: t.id, plannedFor: toLocalDate(), bucket: 'today', repeat: 'daily' });
  });

  it('un-ticking a repeating win removes it and brings the series back to that day', () => {
    const t = useStore.getState().addTask({ title: 'Stretch', bucket: 'today' })!;
    useStore.getState().updateTask(t.id, { repeat: 'daily' });
    useStore.getState().complete(t.id);
    const win = useStore.getState().tasks.find((x) => x.completedAt)!;
    useStore.getState().uncomplete(win.id);
    const s = useStore.getState();
    expect(s.tasks).toHaveLength(1);
    expect(s.tasks[0]).toMatchObject({ id: t.id, plannedFor: toLocalDate(), bucket: 'today' });
  });

  it('deleting a win keeps its drops, and undo brings the task back in place', () => {
    const a = useStore.getState().addTask({ title: 'A', bucket: 'today' })!;
    const b = useStore.getState().addTask({ title: 'B', bucket: 'today', energy: 'high' })!;
    useStore.getState().complete(b.id);
    const order = useStore.getState().tasks.map((t) => t.id);
    useStore.getState().deleteTask(b.id);
    expect(useStore.getState().progress.banked).toBe(3);
    expect(useStore.getState().toast?.message).toBe('Deleted “B”');
    useStore.getState().undo();
    expect(useStore.getState().tasks.map((t) => t.id)).toEqual(order);
    expect(useStore.getState().progress.banked).toBe(0);
    expect(useStore.getState().tasks.find((t) => t.id === a.id)).toBeTruthy();
  });

  it('keeps it plain when celebrations are off', () => {
    useStore.getState().updateSettings({ celebrations: false });
    const t = useStore.getState().addTask({ title: 'Plain', bucket: 'today' })!;
    useStore.getState().complete(t.id);
    expect(useStore.getState().celebration).toBeNull();
    expect(useStore.getState().toast?.message).toBe('Done.');
  });

  it('records keepsakes already earned without a celebration', () => {
    useStore.setState({
      tasks: [
        {
          id: 'old',
          title: 'Old win',
          energy: 'low',
          minutes: 5,
          bucket: 'today',
          repeat: 'none',
          createdAt: '2026-01-01T09:00:00.000Z',
          completedAt: '2026-01-01T10:00:00.000Z',
          completedOn: '2026-01-01',
        },
      ],
    });
    useStore.getState().syncKeepsakes();
    const s = useStore.getState();
    expect(s.progress.found['first-win']).toBeTruthy();
    expect(s.celebration).toBeNull();
  });

  it('restores progress from a backup and clears it on reset', () => {
    useStore.getState().replaceAll([], { banked: 12, bestRhythm: 4, found: { 'first-win': '2026-01-01' } });
    expect(useStore.getState().progress).toEqual({ banked: 12, bestRhythm: 4, found: { 'first-win': '2026-01-01' } });
    useStore.getState().resetAll();
    expect(useStore.getState().progress).toEqual(EMPTY_PROGRESS);
  });
});
