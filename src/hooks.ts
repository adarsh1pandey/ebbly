import { router } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';

import { toLocalDate } from './lib/dates';
import { isOpen } from './lib/planner';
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
