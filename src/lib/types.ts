export type Energy = 'low' | 'medium' | 'high';
export type Bucket = 'today' | 'inbox' | 'later';
export type Repeat = 'none' | 'daily' | 'weekdays' | 'weekly';

export interface Task {
  id: string;
  title: string;
  notes?: string;
  energy: Energy;
  /** Rough size in minutes. null means "not sure". */
  minutes: number | null;
  bucket: Bucket;
  /** Local date (YYYY-MM-DD) the task is planned for. Only used by repeating tasks and future plans. */
  plannedFor?: string;
  repeat: Repeat;
  createdAt: string;
  /** ISO timestamp when done. Done tasks stay as "wins". */
  completedAt?: string;
  /** Local date the task counted as done (lets people log something they did yesterday). */
  completedOn?: string;
  /** True when this task was moved out of Today by a fresh start, so we can offer it back kindly. */
  rolledOver?: boolean;
  /** For a repeating task, the id of the task it came from. */
  seriesId?: string;
  /** Finished with the focus timer. */
  focused?: boolean;
  /** A tiny first step broken off a bigger task. */
  isStep?: boolean;
}

export interface Settings {
  theme: 'system' | 'light' | 'dark';
  nudgeEnabled: boolean;
  nudgeHour: number;
  nudgeMinute: number;
  todayLimit: number;
  hasOnboarded: boolean;
  /** Local date of the last fresh start, so it runs once per day. */
  lastFreshStart?: string;
  /** Finished tasks that make a "full cup" day. A soft aim, never a rule. */
  dailyGoal: number;
  /** Show the garden, keepsakes and little celebrations. */
  celebrations: boolean;
}

export const ENERGY_ORDER: Record<Energy, number> = { low: 0, medium: 1, high: 2 };
export const ENERGY_LABEL: Record<Energy, string> = {
  low: 'Low',
  medium: 'Steady',
  high: 'Charged',
};
