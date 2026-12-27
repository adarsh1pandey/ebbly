import { addDays, daysBetween, isWeekend, toLocalDate } from './dates';
import type { Task } from './types';

/**
 * Gentle progress. Everything here is worked out on the phone from the tasks themselves,
 * so nothing has to be sent anywhere and a backup restores it all.
 *
 * - Drops: every finished task waters the plant. Levels only ever come from drops.
 * - Rhythm: days you showed up, with rest days built in. Missing a day or two never
 *   resets anything, and there are no warnings about losing it.
 * - Keepsakes: small moments worth noticing. Once found, a keepsake stays.
 */

export interface Progress {
  /** Drops from finished tasks that were later deleted, so deleting a win never shrinks the plant. */
  banked: number;
  /** Keepsake id -> local date it was found. */
  found: Record<string, string>;
  /** Highest rhythm ever reached. */
  bestRhythm: number;
}

export const EMPTY_PROGRESS: Progress = { banked: 0, found: {}, bestRhythm: 0 };

/** Drops a finished task gives. Low-energy tasks count as much as any other: showing up is the point. */
export function dropsFor(t: Pick<Task, 'energy' | 'focused'>): number {
  return 2 + (t.energy === 'high' ? 1 : 0) + (t.focused ? 1 : 0);
}

export function totalDrops(tasks: Task[], banked = 0): number {
  let sum = banked;
  for (const t of tasks) if (t.completedOn) sum += dropsFor(t);
  return sum;
}

export interface Stage {
  level: number;
  name: string;
}

const NAMES = [
  'Seed',
  'Sprout',
  'Seedling',
  'Little leaf',
  'Young plant',
  'Budding',
  'First bloom',
  'Blooming',
  'Flourishing',
  'Lush',
  'Little tree',
  'Leafy tree',
  'Shady tree',
  'Old tree',
  'Grove',
];
// Drops needed to reach each level. Early levels come quickly, later ones take weeks.
const THRESHOLDS = [0, 4, 12, 24, 40, 60, 85, 115, 150, 190, 240, 300, 370, 450, 540];
/** Drops at which each named stage starts. */
export const STAGE_DROPS: readonly number[] = THRESHOLDS;

export interface LevelInfo {
  level: number;
  name: string;
  /** Drops collected in the current level. */
  into: number;
  /** Drops the current level needs in total, null at the top level. */
  span: number | null;
  /** 0..1 progress to the next level. */
  progress: number;
  nextName: string | null;
  drops: number;
}

export function levelFor(drops: number): LevelInfo {
  let i = 0;
  while (i + 1 < THRESHOLDS.length && drops >= THRESHOLDS[i + 1]) i++;
  if (i + 1 >= THRESHOLDS.length) {
    // Past the last named level, every 100 drops adds another grove ring.
    const extra = Math.floor((drops - THRESHOLDS[i]) / 100);
    const into = (drops - THRESHOLDS[i]) % 100;
    return {
      level: i + 1 + extra,
      name: extra ? `Grove ${extra + 1}` : NAMES[i],
      into,
      span: 100,
      progress: into / 100,
      nextName: `Grove ${extra + 2}`,
      drops,
    };
  }
  const span = THRESHOLDS[i + 1] - THRESHOLDS[i];
  const into = drops - THRESHOLDS[i];
  return { level: i + 1, name: NAMES[i], into, span, progress: into / span, nextName: NAMES[i + 1], drops };
}

/** Local dates with at least one finished task. */
export function activeDays(tasks: Task[]): Set<string> {
  const days = new Set<string>();
  for (const t of tasks) if (t.completedOn) days.add(t.completedOn);
  return days;
}

export interface Rhythm {
  /** Days you showed up in the current rhythm. */
  days: number;
  /** Rest days the rhythm quietly used. */
  rests: number;
  /** True once something is done today. */
  today: boolean;
}

/** Rest days allowed in any 7 days. Two means a weekend off never costs anything. */
export const RESTS_PER_WEEK = 2;

/**
 * Counts back from today. A day with nothing done is a rest day as long as no more than
 * two rest days fall within any 7 days; the rhythm only ends past that. Today never counts
 * against it, because today isn't over.
 */
export function rhythm(days: Set<string>, today: string): Rhythm {
  const doneToday = days.has(today);
  let d = doneToday ? today : addDays(today, -1);
  let count = 0;
  const rests: string[] = [];
  const restsIn7 = (day: string) => rests.filter((r) => daysBetween(day, r) < 7).length;
  // Never look back further than the oldest win.
  let oldest = today;
  for (const x of days) if (x < oldest) oldest = x;
  while (d >= oldest) {
    if (days.has(d)) count++;
    else {
      if (restsIn7(d) >= RESTS_PER_WEEK) break;
      rests.push(d);
    }
    d = addDays(d, -1);
  }
  // Rest days before the first counted day aren't part of the rhythm.
  const trailing = (() => {
    let n = 0;
    let x = addDays(d, 1);
    while (n < rests.length && !days.has(x) && rests.includes(x)) {
      n++;
      x = addDays(x, 1);
    }
    return n;
  })();
  return { days: count, rests: count ? rests.length - trailing : 0, today: doneToday };
}

/** The longest rhythm in the whole history. */
export function longestRhythm(days: Set<string>): number {
  if (!days.size) return 0;
  const sorted = [...days].sort();
  let best = 0;
  // Each active day could be the end of a rhythm; checking every one is fine for years of data.
  for (const end of sorted) best = Math.max(best, rhythm(days, end).days);
  return best;
}

export function winsOn(tasks: Task[], day: string): number {
  let n = 0;
  for (const t of tasks) if (t.completedOn === day) n++;
  return n;
}

/** Days where the daily goal was reached. */
export function goalDays(tasks: Task[], goal: number): number {
  const counts = new Map<string, number>();
  for (const t of tasks) if (t.completedOn) counts.set(t.completedOn, (counts.get(t.completedOn) ?? 0) + 1);
  let n = 0;
  for (const c of counts.values()) if (c >= goal) n++;
  return n;
}

export interface Keepsake {
  id: string;
  title: string;
  hint: string;
  icon: string;
}

export const KEEPSAKES: Keepsake[] = [
  { id: 'first-win', title: 'First drop', hint: 'Finish your first task', icon: 'water' },
  { id: 'gentle-win', title: 'Gentle win', hint: 'Finish a Low energy task', icon: 'moon' },
  { id: 'big-lift', title: 'Big lift', hint: 'Finish a Charged task', icon: 'sunny' },
  { id: 'tiny-step', title: 'Tiny step', hint: 'Finish a first step you broke off a big task', icon: 'footsteps' },
  { id: 'in-the-flow', title: 'In the flow', hint: 'Finish a task with the focus timer', icon: 'timer' },
  { id: 'deep-water', title: 'Deep water', hint: 'Finish 10 tasks with the focus timer', icon: 'water' },
  { id: 'kind-memory', title: 'Kind memory', hint: 'Log something you did yesterday', icon: 'heart' },
  { id: 'full-cup', title: 'Full cup', hint: 'Reach your daily goal', icon: 'cafe' },
  { id: 'steady-hands', title: 'Steady hands', hint: 'Reach your daily goal on 5 days', icon: 'hand-left' },
  { id: 'rhythm-3', title: 'Finding a rhythm', hint: 'Show up 3 days in a rhythm', icon: 'pulse' },
  { id: 'rhythm-7', title: 'A gentle week', hint: 'Show up 7 days in a rhythm', icon: 'calendar' },
  { id: 'rhythm-30', title: 'Tide keeper', hint: 'Show up 30 days in a rhythm', icon: 'boat' },
  { id: 'welcome-back', title: 'Welcome back', hint: 'Finish something after a few days away', icon: 'home' },
  { id: 'weekend', title: 'Weekend win', hint: 'Finish something on a weekend', icon: 'bicycle' },
  { id: 'early-light', title: 'Early light', hint: 'Finish something before 8 in the morning', icon: 'partly-sunny' },
  { id: 'wins-10', title: 'Ten wins', hint: 'Finish 10 tasks', icon: 'star' },
  { id: 'wins-50', title: 'Fifty wins', hint: 'Finish 50 tasks', icon: 'star-half' },
  { id: 'wins-100', title: 'Hundred wins', hint: 'Finish 100 tasks', icon: 'trophy' },
  { id: 'wins-500', title: 'Five hundred', hint: 'Finish 500 tasks', icon: 'ribbon' },
];

export const keepsake = (id: string) => KEEPSAKES.find((k) => k.id === id);

/** Keepsakes the tasks show have been earned. */
export function earned(tasks: Task[], goal: number, today: string): string[] {
  const done = tasks.filter((t) => t.completedOn);
  const ids = new Set<string>();
  if (!done.length) return [];
  ids.add('first-win');
  const days = activeDays(done);
  let focused = 0;
  for (const t of done) {
    if (t.energy === 'low') ids.add('gentle-win');
    if (t.energy === 'high') ids.add('big-lift');
    if (t.isStep) ids.add('tiny-step');
    if (t.focused) focused++;
    if (t.completedOn && isWeekend(t.completedOn)) ids.add('weekend');
    if (t.completedAt && t.completedOn) {
      const at = new Date(t.completedAt);
      const tickedOn = toLocalDate(at);
      // Logged for an earlier day than the day it was ticked.
      if (t.completedOn < tickedOn) ids.add('kind-memory');
      else if (tickedOn === t.completedOn && at.getHours() >= 4 && at.getHours() < 8) ids.add('early-light');
    }
  }
  if (focused >= 1) ids.add('in-the-flow');
  if (focused >= 10) ids.add('deep-water');
  const g = goalDays(done, goal);
  if (g >= 1) ids.add('full-cup');
  if (g >= 5) ids.add('steady-hands');
  const best = Math.max(longestRhythm(days), rhythm(days, today).days);
  if (best >= 3) ids.add('rhythm-3');
  if (best >= 7) ids.add('rhythm-7');
  if (best >= 30) ids.add('rhythm-30');
  const sorted = [...days].sort();
  for (let i = 1; i < sorted.length; i++) {
    if (daysBetween(sorted[i - 1], sorted[i]) >= 4) {
      ids.add('welcome-back');
      break;
    }
  }
  const n = done.length;
  if (n >= 10) ids.add('wins-10');
  if (n >= 50) ids.add('wins-50');
  if (n >= 100) ids.add('wins-100');
  if (n >= 500) ids.add('wins-500');
  return KEEPSAKES.map((k) => k.id).filter((id) => ids.has(id));
}

/** Short, kind words for a finished task. Picked by count so it varies without feeling random. */
const CHEERS = ['Nice.', 'That counts.', 'Lovely.', 'One more off your mind.', 'Good going.', 'Well done.'];
export const cheer = (n: number) => CHEERS[Math.abs(n) % CHEERS.length];
