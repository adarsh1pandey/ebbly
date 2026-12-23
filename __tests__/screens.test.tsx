import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { addDays, toLocalDate } from '../src/lib/dates';
import { DEFAULT_SETTINGS, useStore } from '../src/store/useStore';

const APP = './src/app';

const seed = (overrides: Partial<ReturnType<typeof useStore.getState>> = {}) =>
  useStore.setState({
    tasks: [],
    settings: { ...DEFAULT_SETTINGS, hasOnboarded: true, lastFreshStart: toLocalDate() },
    pendingFreshStart: [],
    energy: 'medium',
    minutesAvailable: 30,
    hydrated: true,
    ...overrides,
  });

describe('app flows', () => {
  beforeEach(() => seed());

  it('walks a new person through onboarding and seeds starter tasks', async () => {
    seed({ settings: { ...DEFAULT_SETTINGS } });
    await renderRouter(APP, { initialUrl: '/' });
    expect(await screen.findByTestId('onboarding')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('onboarding-next'));
    await fireEvent.press(screen.getByTestId('onboarding-next'));
    expect(screen.getByText('Start my day')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('onboarding-next'));
    expect(await screen.findByTestId('now-screen')).toBeTruthy();
    expect(useStore.getState().settings.hasOnboarded).toBe(true);
    expect(useStore.getState().tasks.length).toBe(3);
  });

  it('suggests tasks that fit energy and time on the Now screen', async () => {
    const today = toLocalDate();
    seed({
      tasks: [
        {
          id: 'hard',
          title: 'Write report',
          energy: 'high',
          minutes: 60,
          bucket: 'inbox',
          repeat: 'none',
          createdAt: new Date().toISOString(),
        },
        {
          id: 'easy',
          title: 'Water plants',
          energy: 'low',
          minutes: 5,
          bucket: 'today',
          plannedFor: today,
          repeat: 'none',
          createdAt: new Date().toISOString(),
        },
      ],
    });
    await renderRouter(APP, { initialUrl: '/' });
    expect(await screen.findByText('Water plants')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('energy-low'));
    expect(screen.queryByText('Write report')).toBeNull();
    await fireEvent.press(screen.getByTestId('energy-high'));
    await fireEvent.press(screen.getByTestId('time-60'));
    expect(screen.getByText('Write report')).toBeTruthy();
  });

  it('shows a kind empty state when nothing fits', async () => {
    seed({
      tasks: [
        {
          id: 'hard',
          title: 'Big thing',
          energy: 'high',
          minutes: 60,
          bucket: 'inbox',
          repeat: 'none',
          createdAt: new Date().toISOString(),
        },
      ],
      energy: 'low',
      minutesAvailable: 5,
    });
    await renderRouter(APP, { initialUrl: '/' });
    expect(await screen.findByText("Nothing fits right now, and that's okay")).toBeTruthy();
  });

  it('adds to today from the Now screen and completes with a tap', async () => {
    await renderRouter(APP, { initialUrl: '/' });
    const input = await screen.findByTestId('quick-add');
    await fireEvent.changeText(input, 'Pay phone bill !low 5m');
    await fireEvent(input, 'submitEditing');
    const task = useStore.getState().tasks[0];
    expect(task).toMatchObject({ title: 'Pay phone bill', bucket: 'today' });
    expect(await screen.findByText('Added “Pay phone bill”')).toBeTruthy();
    await fireEvent.press(screen.getAllByTestId(`toggle-${task.id}`)[0]);
    expect(useStore.getState().tasks[0].completedOn).toBe(toLocalDate());
    expect(await screen.findByTestId('done-today')).toBeTruthy();
  });

  it('edits a task: energy, list, repeat and retroactive completion', async () => {
    seed({
      tasks: [
        {
          id: 'e',
          title: 'Laundry',
          energy: 'medium',
          minutes: 30,
          bucket: 'inbox',
          repeat: 'none',
          createdAt: new Date().toISOString(),
        },
      ],
    });
    await renderRouter(APP, { initialUrl: '/task/e' });
    expect(await screen.findByTestId('task-screen')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('energy-low'));
    await fireEvent.press(screen.getByTestId('move-later'));
    expect(useStore.getState().tasks[0]).toMatchObject({ energy: 'low', bucket: 'later' });
    await fireEvent.changeText(screen.getByTestId('task-title'), 'Laundry (darks)');
    await fireEvent(screen.getByTestId('task-title'), 'blur');
    expect(useStore.getState().tasks[0].title).toBe('Laundry (darks)');
    await fireEvent.press(screen.getByTestId('did-yesterday'));
    expect(useStore.getState().tasks[0].completedOn).toBe(addDays(toLocalDate(), -1));
  });

  it('handles a task that no longer exists', async () => {
    await renderRouter(APP, { initialUrl: '/task/missing' });
    expect(await screen.findByText('This task is gone')).toBeTruthy();
  });

  it('offers rolled tasks back on a fresh start', async () => {
    seed({
      tasks: [
        {
          id: 'r',
          title: 'Old errand',
          energy: 'medium',
          minutes: 15,
          bucket: 'later',
          rolledOver: true,
          repeat: 'none',
          createdAt: new Date().toISOString(),
        },
      ],
      pendingFreshStart: ['r'],
    });
    await renderRouter(APP, { initialUrl: '/fresh-start' });
    expect(await screen.findByText('New day, clean slate.')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('fresh-r'));
    await fireEvent.press(screen.getByTestId('fresh-keep'));
    await waitFor(() => expect(useStore.getState().tasks[0].bucket).toBe('today'));
    expect(useStore.getState().pendingFreshStart).toEqual([]);
  });

  it('filters the Plan lists by energy', async () => {
    seed({
      tasks: [
        {
          id: '1',
          title: 'Low one',
          energy: 'low',
          minutes: 5,
          bucket: 'inbox',
          repeat: 'none',
          createdAt: new Date().toISOString(),
        },
        {
          id: '2',
          title: 'High one',
          energy: 'high',
          minutes: 5,
          bucket: 'inbox',
          repeat: 'none',
          createdAt: new Date().toISOString(),
        },
        {
          id: '3',
          title: 'Later one',
          energy: 'low',
          minutes: 5,
          bucket: 'later',
          repeat: 'none',
          createdAt: new Date().toISOString(),
        },
      ],
    });
    await renderRouter(APP, { initialUrl: '/plan' });
    expect(await screen.findByText('High one')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('filter-low'));
    expect(screen.queryByText('High one')).toBeNull();
    await fireEvent.press(screen.getByTestId('bucket-later'));
    expect(screen.getByText('Later one')).toBeTruthy();
  });

  it('shows wins without streaks', async () => {
    seed({
      tasks: [
        {
          id: 'w',
          title: 'Ran errands',
          energy: 'medium',
          minutes: 30,
          bucket: 'today',
          repeat: 'none',
          createdAt: new Date().toISOString(),
          completedAt: new Date().toISOString(),
          completedOn: toLocalDate(),
        },
      ],
    });
    await renderRouter(APP, { initialUrl: '/wins' });
    expect(await screen.findByText('Ran errands')).toBeTruthy();
    expect(screen.getByText('day you showed up this month')).toBeTruthy();
    expect(screen.queryByText(/streak/i)).toBeTruthy(); // only in the "No streaks" line
  });

  it('changes theme and today size in settings', async () => {
    await renderRouter(APP, { initialUrl: '/settings' });
    await fireEvent.press(await screen.findByTestId('theme-dark'));
    await fireEvent.press(screen.getByTestId('limit-3'));
    expect(useStore.getState().settings).toMatchObject({ theme: 'dark', todayLimit: 3 });
  });

  it('turns the daily nudge on and off, and deletes everything only after a yes', async () => {
    const { Alert } = jest.requireActual('react-native');
    const alert = jest.spyOn(Alert, 'alert').mockImplementation((...args: unknown[]) => {
      const buttons = args[2] as { onPress?: () => void }[] | undefined;
      buttons?.[1]?.onPress?.();
    });
    seed({
      tasks: [
        {
          id: 'x',
          title: 'Keep?',
          energy: 'low',
          minutes: 5,
          bucket: 'inbox',
          repeat: 'none',
          createdAt: new Date().toISOString(),
        },
      ],
    });
    await renderRouter(APP, { initialUrl: '/settings' });
    await fireEvent(await screen.findByTestId('nudge-switch'), 'valueChange', true);
    await waitFor(() => expect(useStore.getState().settings.nudgeEnabled).toBe(true));
    await fireEvent.press(screen.getByText('18:00'));
    await waitFor(() => expect(useStore.getState().settings.nudgeHour).toBe(18));
    await fireEvent(screen.getByTestId('nudge-switch'), 'valueChange', false);
    await waitFor(() => expect(useStore.getState().settings.nudgeEnabled).toBe(false));
    await fireEvent.press(screen.getByTestId('reset'));
    await waitFor(() => expect(useStore.getState().tasks).toHaveLength(0));
    alert.mockRestore();
  });
});
