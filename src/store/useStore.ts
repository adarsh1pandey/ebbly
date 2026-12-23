import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { toLocalDate } from '../lib/dates';
import { makeId } from '../lib/id';
import { parseQuickAdd } from '../lib/parse';
import { completeTask, freshStart, isOpen, uncompleteTask } from '../lib/planner';
import type { Bucket, Energy, Settings, Task } from '../lib/types';

export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  nudgeEnabled: false,
  nudgeHour: 9,
  nudgeMinute: 0,
  todayLimit: 5,
  hasOnboarded: false,
};

export interface AddInput {
  title: string;
  energy?: Energy;
  minutes?: number | null;
  bucket?: Bucket;
  notes?: string;
}

interface State {
  tasks: Task[];
  settings: Settings;
  /** Last energy the person picked on the Now screen. */
  energy: Energy;
  minutesAvailable: number;
  /** Tasks moved by the most recent fresh start, so the welcome sheet can offer them back. */
  pendingFreshStart: string[];
  hydrated: boolean;

  addTask: (input: AddInput) => Task | null;
  quickAdd: (text: string, fallbackBucket?: Bucket) => Task | null;
  updateTask: (id: string, patch: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  complete: (id: string, on?: string) => void;
  uncomplete: (id: string) => void;
  moveTo: (id: string, bucket: Bucket) => void;
  breakDown: (id: string, firstStep: string) => Task | null;
  runFreshStart: () => number;
  acceptFreshStart: (ids: string[]) => void;
  setEnergy: (e: Energy) => void;
  setMinutes: (m: number) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  replaceAll: (tasks: Task[]) => void;
  resetAll: () => void;
}

const today = () => toLocalDate();

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      tasks: [],
      settings: DEFAULT_SETTINGS,
      energy: 'medium',
      minutesAvailable: 30,
      pendingFreshStart: [],
      hydrated: false,

      addTask: (input) => {
        const title = input.title.trim();
        if (!title) return null;
        const bucket = input.bucket ?? 'inbox';
        const task: Task = {
          id: makeId(),
          title: title.slice(0, 500),
          notes: input.notes?.trim() || undefined,
          energy: input.energy ?? 'medium',
          minutes: input.minutes ?? null,
          bucket,
          plannedFor: bucket === 'today' ? today() : undefined,
          repeat: 'none',
          createdAt: new Date().toISOString(),
        };
        set((s) => ({ tasks: [task, ...s.tasks] }));
        return task;
      },

      quickAdd: (text, fallbackBucket = 'inbox') => {
        const p = parseQuickAdd(text);
        if (!p.title) return null;
        return get().addTask({
          title: p.title,
          energy: p.energy,
          minutes: p.minutes ?? null,
          bucket: p.bucket ?? fallbackBucket,
        });
      },

      updateTask: (id, patch) =>
        set((s) => ({
          tasks: s.tasks.map((t) => {
            if (t.id !== id) return t;
            const next = { ...t, ...patch };
            if (patch.title !== undefined) next.title = patch.title.trim().slice(0, 500) || t.title;
            if (patch.repeat && patch.repeat !== 'none' && !next.plannedFor) {
              next.plannedFor = today();
              next.bucket = 'today';
            }
            return next;
          }),
        })),

      deleteTask: (id) => set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })),

      complete: (id, on) => set((s) => ({ tasks: completeTask(s.tasks, id, on ?? today(), new Date().toISOString()) })),

      uncomplete: (id) => set((s) => ({ tasks: uncompleteTask(s.tasks, id) })),

      moveTo: (id, bucket) =>
        set((s) => ({
          tasks: s.tasks.map((t) =>
            t.id === id
              ? {
                  ...t,
                  bucket,
                  rolledOver: false,
                  plannedFor: t.repeat !== 'none' ? t.plannedFor : bucket === 'today' ? today() : undefined,
                }
              : t,
          ),
        })),

      breakDown: (id, firstStep) => {
        const parent = get().tasks.find((t) => t.id === id);
        const title = firstStep.trim();
        if (!parent || !title) return null;
        const step = get().addTask({
          title,
          energy: 'low',
          minutes: 5,
          bucket: 'today',
          notes: `First step of: ${parent.title}`,
        });
        return step;
      },

      runFreshStart: () => {
        const day = today();
        const { tasks, settings } = get();
        const { tasks: next, rolled } = freshStart(tasks, day);
        const already = settings.lastFreshStart === day;
        const moved = next.filter((t, i) => t.rolledOver && !tasks[i].rolledOver).map((t) => t.id);
        set((s) => ({
          tasks: next,
          settings: { ...s.settings, lastFreshStart: day },
          pendingFreshStart: already ? s.pendingFreshStart : moved,
        }));
        return already ? 0 : rolled;
      },

      acceptFreshStart: (ids) =>
        set((s) => {
          const day = today();
          const pick = new Set(ids);
          return {
            pendingFreshStart: [],
            tasks: s.tasks.map((t) =>
              pick.has(t.id) && isOpen(t) ? { ...t, bucket: 'today', plannedFor: day, rolledOver: false } : t,
            ),
          };
        }),

      setEnergy: (energy) => set({ energy }),
      setMinutes: (minutesAvailable) => set({ minutesAvailable }),
      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      replaceAll: (tasks) => set({ tasks, pendingFreshStart: [] }),
      resetAll: () => set({ tasks: [], settings: { ...DEFAULT_SETTINGS, hasOnboarded: true }, pendingFreshStart: [] }),
    }),
    {
      name: 'ebbly-store',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({
        tasks: s.tasks,
        settings: s.settings,
        energy: s.energy,
        minutesAvailable: s.minutesAvailable,
        pendingFreshStart: s.pendingFreshStart,
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<State>;
        return {
          ...current,
          ...p,
          tasks: Array.isArray(p.tasks) ? p.tasks : [],
          settings: { ...DEFAULT_SETTINGS, ...(p.settings ?? {}) },
        };
      },
      onRehydrateStorage: () => () => {
        useStore.setState({ hydrated: true });
      },
    },
  ),
);
