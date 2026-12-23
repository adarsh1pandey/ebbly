import {
  completeTask,
  daysShowedUp,
  freshStart,
  nextOccurrence,
  suggest,
  uncompleteTask,
  winsByDay,
} from '../src/lib/planner';
import type { Task } from '../src/lib/types';

const T = (over: Partial<Task>): Task => ({
  id: over.id ?? Math.random().toString(36).slice(2),
  title: 'task',
  energy: 'medium',
  minutes: 15,
  bucket: 'inbox',
  repeat: 'none',
  createdAt: '2026-12-20T09:00:00.000Z',
  ...over,
});

describe('nextOccurrence', () => {
  it('handles each repeat', () => {
    expect(nextOccurrence('daily', '2026-12-23')).toBe('2026-12-24');
    expect(nextOccurrence('weekly', '2026-12-23')).toBe('2026-12-30');
    expect(nextOccurrence('weekdays', '2026-12-25')).toBe('2026-12-28'); // Fri -> Mon
    expect(nextOccurrence('weekdays', '2026-12-23')).toBe('2026-12-24');
    expect(nextOccurrence('none', '2026-12-23')).toBeUndefined();
  });
});

describe('freshStart', () => {
  const today = '2026-12-23';

  it('quietly moves yesterday’s unfinished Today tasks to Later', () => {
    const tasks = [T({ id: 'a', bucket: 'today', plannedFor: '2026-12-22' })];
    const { tasks: out, rolled } = freshStart(tasks, today);
    expect(rolled).toBe(1);
    expect(out[0]).toMatchObject({ bucket: 'later', rolledOver: true, plannedFor: undefined });
  });

  it('leaves today’s plan and done tasks alone', () => {
    const tasks = [
      T({ id: 'a', bucket: 'today', plannedFor: today }),
      T({ id: 'b', bucket: 'today', plannedFor: '2026-12-22', completedAt: 'x', completedOn: '2026-12-22' }),
      T({ id: 'c', bucket: 'inbox' }),
    ];
    const { tasks: out, rolled } = freshStart(tasks, today);
    expect(rolled).toBe(0);
    expect(out).toEqual(tasks);
  });

  it('brings a repeating task into Today on its day', () => {
    const { tasks: out } = freshStart([T({ id: 'r', repeat: 'daily', bucket: 'later', plannedFor: today })], today);
    expect(out[0].bucket).toBe('today');
  });

  it('skips missed repeat days without guilt', () => {
    const { tasks: out, rolled } = freshStart(
      [T({ id: 'r', repeat: 'weekly', bucket: 'today', plannedFor: '2026-12-02' })],
      today,
    );
    expect(rolled).toBe(0);
    expect(out[0]).toMatchObject({ plannedFor: '2026-12-23', bucket: 'today' });
  });

  it('moves a missed repeat to its next future day', () => {
    const { tasks: out } = freshStart(
      [T({ id: 'r', repeat: 'weekly', bucket: 'today', plannedFor: '2026-12-21' })],
      today,
    );
    expect(out[0]).toMatchObject({ plannedFor: '2026-12-28', bucket: 'later' });
  });

  it('is idempotent', () => {
    const tasks = [
      T({ id: 'a', bucket: 'today', plannedFor: '2026-12-21' }),
      T({ id: 'r', repeat: 'daily', plannedFor: '2026-12-01', bucket: 'today' }),
    ];
    const once = freshStart(tasks, today).tasks;
    const twice = freshStart(once, today);
    expect(twice.tasks).toEqual(once);
    expect(twice.rolled).toBe(0);
  });

  it('handles a year away without hanging', () => {
    const { tasks: out } = freshStart([T({ repeat: 'daily', plannedFor: '2025-01-01', bucket: 'today' })], today);
    expect(out[0].plannedFor! >= '2025-01-01').toBe(true);
  });
});

describe('completeTask', () => {
  it('marks a one-off task done on the given day', () => {
    const out = completeTask([T({ id: 'a' })], 'a', '2026-12-22', '2026-12-23T10:00:00Z');
    expect(out[0]).toMatchObject({ completedOn: '2026-12-22', completedAt: '2026-12-23T10:00:00Z' });
  });
  it('ignores unknown or already done tasks', () => {
    const tasks = [T({ id: 'a', completedAt: 'x', completedOn: '2026-12-01' })];
    expect(completeTask(tasks, 'a', '2026-12-23', 'y')).toBe(tasks);
    expect(completeTask(tasks, 'zzz', '2026-12-23', 'y')).toBe(tasks);
  });
  it('keeps a win and moves a repeating task forward', () => {
    const out = completeTask(
      [T({ id: 'r', repeat: 'daily', bucket: 'today', plannedFor: '2026-12-23' })],
      'r',
      '2026-12-23',
      'now',
    );
    expect(out).toHaveLength(2);
    const [win, series] = out;
    expect(win).toMatchObject({ repeat: 'none', seriesId: 'r', completedOn: '2026-12-23' });
    expect(win.id).not.toBe('r');
    expect(series).toMatchObject({ id: 'r', plannedFor: '2026-12-24', bucket: 'later' });
    expect(series.completedAt).toBeUndefined();
  });
  it('undoes completion', () => {
    const done = completeTask([T({ id: 'a' })], 'a', '2026-12-23', 'now');
    expect(uncompleteTask(done, 'a')[0].completedAt).toBeUndefined();
  });
});

describe('suggest', () => {
  const today = '2026-12-23';
  it('never suggests more energy than you have', () => {
    const tasks = [T({ id: 'hard', energy: 'high' }), T({ id: 'easy', energy: 'low' })];
    expect(suggest(tasks, 'low', 30, today).map((s) => s.task.id)).toEqual(['easy']);
  });
  it('respects the time you have', () => {
    const tasks = [T({ id: 'long', minutes: 60 }), T({ id: 'short', minutes: 10 })];
    expect(suggest(tasks, 'high', 15, today).map((s) => s.task.id)).toEqual(['short']);
  });
  it('treats unknown size as 15 minutes', () => {
    expect(suggest([T({ id: 'u', minutes: null })], 'medium', 5, today)).toHaveLength(0);
    expect(suggest([T({ id: 'u', minutes: null })], 'medium', 15, today)).toHaveLength(1);
  });
  it('puts today’s list first and returns at most three', () => {
    const tasks = [
      T({ id: '1' }),
      T({ id: '2' }),
      T({ id: 't', bucket: 'today', plannedFor: today }),
      T({ id: '3' }),
      T({ id: '4' }),
    ];
    const out = suggest(tasks, 'medium', 30, today);
    expect(out).toHaveLength(3);
    expect(out[0].task.id).toBe('t');
    expect(out[0].reason).toBe('On your list for today');
  });
  it('favours small tasks when energy is low', () => {
    const tasks = [T({ id: 'big', energy: 'low', minutes: 30 }), T({ id: 'tiny', energy: 'low', minutes: 5 })];
    expect(suggest(tasks, 'low', 30, today)[0].task.id).toBe('tiny');
  });
  it('skips done tasks and future repeats', () => {
    const tasks = [
      T({ id: 'done', completedAt: 'x' }),
      T({ id: 'future', repeat: 'daily', plannedFor: '2026-12-24' }),
      T({ id: 'futureOnce', plannedFor: '2026-12-30' }),
    ];
    expect(suggest(tasks, 'high', 180, today)).toHaveLength(0);
  });
});

describe('wins', () => {
  const tasks = [
    T({ id: 'a', completedOn: '2026-12-01', completedAt: '2026-12-01T10:00:00Z' }),
    T({ id: 'b', completedOn: '2026-12-01', completedAt: '2026-12-01T12:00:00Z' }),
    T({ id: 'c', completedOn: '2026-12-05', completedAt: '2026-12-05T12:00:00Z' }),
    T({ id: 'd', completedOn: '2026-11-30', completedAt: '2026-11-30T12:00:00Z' }),
    T({ id: 'open' }),
  ];
  it('counts days showed up in a month, not streaks', () => {
    expect(daysShowedUp(tasks, '2026-12')).toBe(2);
    expect(daysShowedUp(tasks, '2026-11')).toBe(1);
  });
  it('groups wins newest first', () => {
    const g = winsByDay(tasks);
    expect(g.map((x) => x.day)).toEqual(['2026-12-05', '2026-12-01', '2026-11-30']);
    expect(g[1].items.map((t) => t.id)).toEqual(['b', 'a']);
  });
});
