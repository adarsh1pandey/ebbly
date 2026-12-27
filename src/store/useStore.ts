import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { toLocalDate } from '../lib/dates';
import { makeId } from '../lib/id';
import { parseQuickAdd } from '../lib/parse';
import { completeTask, freshStart, isOpen, uncompleteTask } from '../lib/planner';
import {
  activeDays,
  cheer,
  dropsFor,
  earned,
  EMPTY_PROGRESS,
  levelFor,
  rhythm,
  totalDrops,
  winsOn,
  type Progress,
} from '../lib/progress';
import type { Bucket, Energy, Settings, Task } from '../lib/types';

export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  nudgeEnabled: false,
  nudgeHour: 9,
  nudgeMinute: 0,
  todayLimit: 5,
  hasOnboarded: false,
  dailyGoal: 3,
  celebrations: true,
};

/** A moment worth a bigger celebration than the usual toast. Not saved. */
export interface Celebration {
  levelUp?: { from: number; to: number; name: string };
  keepsakes: string[];
}

/** The small message at the bottom of the screen. Not saved. */
export interface Toast {
  key: number;
  message: string;
  /** What Undo puts back. */
  undo?: { kind: 'complete'; taskId: string; before: Task[] } | { kind: 'delete'; before: Task[]; banked: number };
}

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
  progress: Progress;
  celebration: Celebration | null;
  toast: Toast | null;
  hydrated: boolean;

  addTask: (input: AddInput) => Task | null;
  quickAdd: (text: string, fallbackBucket?: Bucket) => Task | null;
  updateTask: (id: string, patch: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  complete: (id: string, on?: string, opts?: { focused?: boolean }) => void;
  uncomplete: (id: string) => void;
  moveTo: (id: string, bucket: Bucket) => void;
  breakDown: (id: string, firstStep: string) => Task | null;
  runFreshStart: () => number;
  acceptFreshStart: (ids: string[]) => void;
  setEnergy: (e: Energy) => void;
  setMinutes: (m: number) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  replaceAll: (tasks: Task[], progress?: Partial<Progress>) => void;
  resetAll: () => void;
  undo: () => void;
  dismissToast: () => void;
  dismissCelebration: () => void;
  /** Quietly records keepsakes already earned (used after loading or restoring). */
  syncKeepsakes: () => void;
}

let toastKey = 0;

const today = () => toLocalDate();

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      tasks: [],
      settings: DEFAULT_SETTINGS,
      energy: 'medium',
      minutesAvailable: 30,
      pendingFreshStart: [],
      progress: EMPTY_PROGRESS,
      celebration: null,
      toast: null,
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

      deleteTask: (id) =>
        set((s) => {
          const task = s.tasks.find((t) => t.id === id);
          if (!task) return {};
          // A deleted win keeps its drops, so the plant never shrinks.
          const banked = task.completedOn ? dropsFor(task) : 0;
          return {
            tasks: s.tasks.filter((t) => t.id !== id),
            progress: { ...s.progress, banked: s.progress.banked + banked },
            toast: {
              key: ++toastKey,
              message: `Deleted “${task.title.length > 32 ? `${task.title.slice(0, 30)}…` : task.title}”`,
              undo: { kind: 'delete', before: s.tasks, banked },
            },
          };
        }),

      complete: (id, on, opts) => {
        const s = get();
        const task = s.tasks.find((t) => t.id === id);
        if (!task || task.completedAt) return;
        const day = on ?? today();
        const tasks = completeTask(s.tasks, id, day, new Date().toISOString(), opts);
        const goal = s.settings.dailyGoal;
        const before = levelFor(totalDrops(s.tasks, s.progress.banked));
        const after = levelFor(totalDrops(tasks, s.progress.banked));
        const found = { ...s.progress.found };
        const fresh: string[] = [];
        for (const k of earned(tasks, goal, today())) {
          if (!found[k]) {
            found[k] = today();
            fresh.push(k);
          }
        }
        const r = rhythm(activeDays(tasks), today());
        const progress: Progress = { ...s.progress, found, bestRhythm: Math.max(s.progress.bestRhythm, r.days) };
        const n = winsOn(tasks, day);
        const reachedGoal = day === today() && n === goal;
        const gained = after.drops - before.drops;
        const on_ = s.settings.celebrations;
        const message = !on_
          ? 'Done.'
          : reachedGoal
            ? `Daily goal reached. +${gained} drops. Rest is welcome now.`
            : `+${gained} drops. ${cheer(after.drops)}`;
        const celebrate = on_ && (after.level > before.level || fresh.length > 0);
        set({
          tasks,
          progress,
          toast: { key: ++toastKey, message, undo: { kind: 'complete', taskId: id, before: s.tasks } },
          celebration: celebrate
            ? {
                keepsakes: fresh,
                levelUp:
                  after.level > before.level ? { from: before.level, to: after.level, name: after.name } : undefined,
              }
            : s.celebration,
        });
      },

      uncomplete: (id) => set((s) => ({ tasks: uncompleteTask(s.tasks, id) })),

      undo: () => {
        const t = get().toast;
        if (!t?.undo) return set({ toast: null });
        if (t.undo.kind === 'complete') {
          // Put the list back as it was before the tick (which also steps a repeating task back),
          // keeping anything added since.
          const before = t.undo.before;
          const known = new Set(before.map((b) => b.id));
          set((s) => {
            const win = s.tasks.find((x) => !known.has(x.id) && x.completedAt);
            const added = s.tasks.filter((x) => !known.has(x.id) && x !== win);
            return { tasks: [...added, ...before], toast: null, celebration: null };
          });
          return;
        }
        const { before, banked } = t.undo;
        set((s) => {
          const ids = new Set(s.tasks.map((x) => x.id));
          const restored = before.filter((b) => !ids.has(b.id));
          return {
            tasks: [...s.tasks, ...restored].sort(
              (a, b) => before.findIndex((x) => x.id === a.id) - before.findIndex((x) => x.id === b.id),
            ),
            progress: { ...s.progress, banked: Math.max(0, s.progress.banked - banked) },
            toast: null,
          };
        });
      },

      dismissToast: () => set({ toast: null }),
      dismissCelebration: () => set({ celebration: null }),

      syncKeepsakes: () =>
        set((s) => {
          const found = { ...s.progress.found };
          let changed = false;
          for (const k of earned(s.tasks, s.settings.dailyGoal, today())) {
            if (!found[k]) {
              found[k] = today();
              changed = true;
            }
          }
          const best = Math.max(s.progress.bestRhythm, rhythm(activeDays(s.tasks), today()).days);
          if (!changed && best === s.progress.bestRhythm) return {};
          return { progress: { ...s.progress, found, bestRhythm: best } };
        }),

      moveTo: (id, bucket) =>
        set((s) => ({
          tasks: s.tasks.map((t) =>
            t.id === id
              ? {
                  ...t,
                  bucket,
                  rolledOver: false,
                  plannedFor: bucket === 'today' ? today() : t.repeat !== 'none' ? t.plannedFor : undefined,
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
        if (step) get().updateTask(step.id, { isStep: true });
        return step ? { ...step, isStep: true } : null;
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
      replaceAll: (tasks, progress) =>
        set((s) => ({
          tasks,
          pendingFreshStart: [],
          toast: null,
          progress: progress ? { ...EMPTY_PROGRESS, ...progress } : s.progress,
        })),
      resetAll: () =>
        set({
          tasks: [],
          settings: { ...DEFAULT_SETTINGS, hasOnboarded: true },
          pendingFreshStart: [],
          progress: EMPTY_PROGRESS,
          toast: null,
          celebration: null,
        }),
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
        progress: s.progress,
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<State>;
        return {
          ...current,
          ...p,
          tasks: Array.isArray(p.tasks) ? p.tasks : [],
          settings: { ...DEFAULT_SETTINGS, ...(p.settings ?? {}) },
          progress: { ...EMPTY_PROGRESS, ...(p.progress ?? {}) },
          celebration: null,
          toast: null,
        };
      },
      onRehydrateStorage: () => () => {
        // Keepsakes already earned before this version are recorded without a fuss.
        useStore.getState().syncKeepsakes();
        useStore.setState({ hydrated: true });
      },
    },
  ),
);
