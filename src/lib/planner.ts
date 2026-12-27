import { addDays, daysBetween, isWeekend, parseLocalDate } from './dates';
import { makeId } from './id';
import { ENERGY_ORDER, type Energy, type Repeat, type Task } from './types';

export const isOpen = (t: Task) => !t.completedAt;

/** Next date a repeating task should come back, counted from `from`. */
export function nextOccurrence(repeat: Repeat, from: string): string | undefined {
  switch (repeat) {
    case 'daily':
      return addDays(from, 1);
    case 'weekly':
      return addDays(from, 7);
    case 'weekdays': {
      let next = addDays(from, 1);
      while (isWeekend(next)) next = addDays(next, 1);
      return next;
    }
    default:
      return undefined;
  }
}

/**
 * The daily fresh start. Nothing ever turns red or "overdue":
 * - open one-off tasks left in Today from an earlier day move quietly to Later
 * - repeating tasks whose day has come move into Today
 * - repeating tasks that were missed simply skip ahead to their next day
 * - future-planned one-off tasks arrive in Today on their day
 */
export function freshStart(tasks: Task[], today: string): { tasks: Task[]; rolled: number } {
  let rolled = 0;
  const next = tasks.map((t) => {
    if (!isOpen(t)) return t;

    if (t.repeat !== 'none' && t.plannedFor) {
      if (t.plannedFor === today) return { ...t, bucket: 'today' as const };
      if (t.plannedFor < today) {
        let d = t.plannedFor;
        // Skip missed days without counting them against anyone.
        let guard = 0;
        while (d < today && guard < 400) {
          const n = nextOccurrence(t.repeat, d);
          if (!n) break;
          d = n;
          guard++;
        }
        return { ...t, plannedFor: d, bucket: d === today ? ('today' as const) : ('later' as const) };
      }
      return t;
    }

    if (t.plannedFor === today && t.bucket !== 'today') return { ...t, bucket: 'today' as const };
    if (t.plannedFor && t.plannedFor < today) {
      rolled++;
      return { ...t, bucket: 'later' as const, plannedFor: undefined, rolledOver: true };
    }
    return t;
  });
  return { tasks: next, rolled };
}

/**
 * Marks a task done on a given local date. For a repeating task, the done copy is
 * kept as a win and the series moves to its next day.
 */
export function completeTask(
  tasks: Task[],
  id: string,
  on: string,
  nowIso: string,
  opts: { focused?: boolean } = {},
): Task[] {
  const task = tasks.find((t) => t.id === id);
  if (!task || task.completedAt) return tasks;
  const focused = opts.focused ? { focused: true } : {};

  if (task.repeat === 'none') {
    return tasks.map((t) =>
      t.id === id ? { ...t, ...focused, completedAt: nowIso, completedOn: on, rolledOver: false } : t,
    );
  }

  const win: Task = {
    ...task,
    ...focused,
    id: makeId(),
    repeat: 'none',
    seriesId: task.seriesId ?? task.id,
    completedAt: nowIso,
    completedOn: on,
    bucket: 'today',
    plannedFor: on,
  };
  const nextDay = nextOccurrence(task.repeat, on > (task.plannedFor ?? on) ? on : (task.plannedFor ?? on));
  const series = tasks.map((t) =>
    t.id === id ? { ...t, plannedFor: nextDay, bucket: 'later' as const, rolledOver: false } : t,
  );
  return [win, ...series];
}

/**
 * Undoes a finish. For a win that came from a repeating task, the win is removed and the
 * series steps back to that day, so undo never leaves a duplicate behind.
 */
export function uncompleteTask(tasks: Task[], id: string): Task[] {
  const task = tasks.find((t) => t.id === id);
  if (!task || !task.completedAt) return tasks;
  const series = task.seriesId ? tasks.find((t) => t.id === task.seriesId && isOpen(t)) : undefined;
  if (series) {
    const back = task.plannedFor ?? task.completedOn;
    return tasks
      .filter((t) => t.id !== id)
      .map((t) =>
        t.id === series.id && (!t.plannedFor || !back || back < t.plannedFor)
          ? { ...t, plannedFor: back, bucket: 'today' as const }
          : t,
      );
  }
  return tasks.map((t) =>
    t.id === id ? { ...t, completedAt: undefined, completedOn: undefined, focused: undefined } : t,
  );
}

export interface Suggestion {
  task: Task;
  score: number;
  reason: string;
}

/**
 * Picks up to three tasks that fit how the person feels and how much time they have.
 * Energy above what they have now is never suggested; small, matching tasks rise to the top.
 */
export function suggest(
  tasks: Task[],
  energy: Energy,
  minutesAvailable: number,
  today: string,
  limit = 3,
): Suggestion[] {
  const cap = ENERGY_ORDER[energy];
  const scored: Suggestion[] = [];
  for (const t of tasks) {
    if (!isOpen(t)) continue;
    if (t.repeat !== 'none' && t.plannedFor && t.plannedFor > today) continue;
    if (t.plannedFor && t.repeat === 'none' && t.plannedFor > today) continue;
    const need = ENERGY_ORDER[t.energy];
    if (need > cap) continue;
    const size = t.minutes ?? 15;
    if (size > minutesAvailable) continue;

    let score = 0;
    let reason = '';
    if (t.bucket === 'today') {
      score += 50;
      reason = 'On your list for today';
    } else if (t.bucket === 'inbox') score += 10;

    if (need === cap) {
      score += 20;
      if (!reason) reason = 'Matches your energy';
    } else score += 8;

    const fit = size / minutesAvailable;
    if (fit >= 0.4 && fit <= 1) score += 12;
    if (energy === 'low' && size <= 10) {
      score += 15;
      if (!reason) reason = 'Small and gentle';
    }
    if (t.rolledOver) score += 5;
    const age = daysBetween(t.createdAt.slice(0, 10), today);
    score += Math.min(Math.max(age, 0), 14) * 0.5;
    if (!reason) reason = size <= 10 ? 'Quick win' : 'Fits your time';
    scored.push({ task: t, score, reason });
  }
  return scored.sort((a, b) => b.score - a.score || a.task.createdAt.localeCompare(b.task.createdAt)).slice(0, limit);
}

/** Days in a month on which at least one thing got done. Never a streak that can break. */
export function daysShowedUp(tasks: Task[], yearMonth: string): number {
  const days = new Set<string>();
  for (const t of tasks) if (t.completedOn?.startsWith(yearMonth)) days.add(t.completedOn);
  return days.size;
}

export function winsByDay(tasks: Task[]): { day: string; items: Task[] }[] {
  const map = new Map<string, Task[]>();
  for (const t of tasks) {
    if (!t.completedOn) continue;
    const list = map.get(t.completedOn) ?? [];
    list.push(t);
    map.set(t.completedOn, list);
  }
  return [...map.entries()]
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .map(([day, items]) => ({
      day,
      items: items.sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? '')),
    }));
}

export function weekdayName(s: string): string {
  return parseLocalDate(s).toLocaleDateString(undefined, { weekday: 'short' });
}
