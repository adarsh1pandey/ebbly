import { act } from '@testing-library/react-native';

import { toLocalDate, addDays } from '../src/lib/dates';
import { DEFAULT_SETTINGS, useStore } from '../src/store/useStore';

const reset = () =>
  useStore.setState({ tasks: [], settings: { ...DEFAULT_SETTINGS, hasOnboarded: true }, pendingFreshStart: [] });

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
});
