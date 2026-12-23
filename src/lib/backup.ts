import type { Settings, Task } from './types';

export const BACKUP_VERSION = 1;

export interface Backup {
  app: 'ebbly';
  version: number;
  exportedAt: string;
  tasks: Task[];
  settings?: Partial<Settings>;
}

const ENERGIES = ['low', 'medium', 'high'];
const BUCKETS = ['today', 'inbox', 'later'];
const REPEATS = ['none', 'daily', 'weekdays', 'weekly'];
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function makeBackup(tasks: Task[], settings: Settings, now: Date = new Date()): Backup {
  return { app: 'ebbly', version: BACKUP_VERSION, exportedAt: now.toISOString(), tasks, settings };
}

function cleanTask(raw: unknown): Task | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || !r.id) return null;
  if (typeof r.title !== 'string' || !r.title.trim()) return null;
  const task: Task = {
    id: r.id,
    title: r.title.slice(0, 500),
    energy: ENERGIES.includes(r.energy as string) ? (r.energy as Task['energy']) : 'medium',
    minutes: typeof r.minutes === 'number' && r.minutes > 0 && r.minutes <= 600 ? r.minutes : null,
    bucket: BUCKETS.includes(r.bucket as string) ? (r.bucket as Task['bucket']) : 'inbox',
    repeat: REPEATS.includes(r.repeat as string) ? (r.repeat as Task['repeat']) : 'none',
    createdAt: typeof r.createdAt === 'string' ? r.createdAt : new Date().toISOString(),
  };
  if (typeof r.notes === 'string') task.notes = r.notes.slice(0, 5000);
  if (typeof r.plannedFor === 'string' && DATE.test(r.plannedFor)) task.plannedFor = r.plannedFor;
  if (typeof r.completedAt === 'string') task.completedAt = r.completedAt;
  if (typeof r.completedOn === 'string' && DATE.test(r.completedOn)) task.completedOn = r.completedOn;
  if (task.completedAt && !task.completedOn) task.completedOn = task.completedAt.slice(0, 10);
  if (r.rolledOver === true) task.rolledOver = true;
  if (typeof r.seriesId === 'string') task.seriesId = r.seriesId;
  return task;
}

/** Reads a backup file's text. Throws a friendly error when the file isn't an Ebbly backup. */
export function parseBackup(text: string): Backup {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("That file isn't a readable backup.");
  }
  if (!data || typeof data !== 'object' || (data as Backup).app !== 'ebbly') {
    throw new Error("That file isn't an Ebbly backup.");
  }
  const b = data as Backup;
  if (typeof b.version !== 'number' || b.version > BACKUP_VERSION) {
    throw new Error('This backup is from a newer version of Ebbly. Please update the app first.');
  }
  if (!Array.isArray(b.tasks)) throw new Error('This backup has no tasks in it.');
  const seen = new Set<string>();
  const tasks: Task[] = [];
  for (const raw of b.tasks) {
    const t = cleanTask(raw);
    if (t && !seen.has(t.id)) {
      seen.add(t.id);
      tasks.push(t);
    }
  }
  return { ...b, tasks };
}
