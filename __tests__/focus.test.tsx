import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { toLocalDate } from '../src/lib/dates';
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

describe('focus', () => {
  it('runs the focus timer and celebrates when done', async () => {
    jest.useFakeTimers();
    seed({
      tasks: [
        {
          id: 'f',
          title: 'Tidy desk',
          energy: 'low',
          minutes: 5,
          bucket: 'today',
          plannedFor: toLocalDate(),
          repeat: 'none',
          createdAt: new Date().toISOString(),
        },
      ],
    });
    await renderRouter(APP, { initialUrl: '/focus/f' });
    expect(await screen.findByTestId('focus-screen')).toBeTruthy();
    await act(async () => {
      jest.advanceTimersByTime(65_000);
    });
    expect(screen.getByTestId('elapsed').props.children).toBe('1:05');
    await fireEvent.press(screen.getByTestId('focus-pause'));
    expect(screen.getByText('Paused')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('focus-done'));
    expect(await screen.findByTestId('focus-finished')).toBeTruthy();
    expect(useStore.getState().tasks[0].completedAt).toBeDefined();
  });
});
