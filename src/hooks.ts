import { router } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';

import { toLocalDate } from './lib/dates';
import { isOpen } from './lib/planner';
import { activeDays, levelFor, rhythm, totalDrops, winsOn } from './lib/progress';
import type { Bucket, Task } from './lib/types';
import { useStore } from './store/useStore';

export function useOpenTasks(bucket: Bucket) {
  return useStore(useShallow((s) => s.tasks.filter((t) => isOpen(t) && t.bucket === bucket)));
}

export function useDoneToday() {
  const today = toLocalDate();
  return useStore(useShallow((s) => s.tasks.filter((t) => t.completedOn === today)));
}

/** Shared handlers for task rows. */
export function useTaskActions() {
  const complete = useStore((s) => s.complete);
  const uncomplete = useStore((s) => s.uncomplete);
  const onToggle = useCallback(
    (t: Task) => (t.completedAt ? uncomplete(t.id) : complete(t.id)),
    [complete, uncomplete],
  );
  const onOpen = useCallback((t: Task) => router.push({ pathname: '/task/[id]', params: { id: t.id } }), []);
  return useMemo(() => ({ onToggle, onOpen }), [onToggle, onOpen]);
}

/** Plant level, rhythm and today's count, worked out from the tasks. */
export function useProgress() {
  const tasks = useStore((s) => s.tasks);
  const banked = useStore((s) => s.progress.banked);
  const best = useStore((s) => s.progress.bestRhythm);
  const goal = useStore((s) => s.settings.dailyGoal);
  const today = toLocalDate();
  return useMemo(() => {
    const level = levelFor(totalDrops(tasks, banked));
    const r = rhythm(activeDays(tasks), today);
    return { level, rhythm: r, best: Math.max(best, r.days), doneToday: winsOn(tasks, today), goal, today };
  }, [tasks, banked, best, goal, today]);
}
