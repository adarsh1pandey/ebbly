import { addDays } from '../src/lib/dates';
import {
  activeDays,
  cheer,
  dropsFor,
  earned,
  goalDays,
  KEEPSAKES,
  levelFor,
  longestRhythm,
  rhythm,
  STAGE_DROPS,
  totalDrops,
  winsOn,
} from '../src/lib/progress';
import type { Task } from '../src/lib/types';

const TODAY = '2026-12-16'; // a Wednesday

let n = 0;
const win = (on: string, extra: Partial<Task> = {}): Task => ({
  id: `w${++n}`,
  title: `Win ${n}`,
  energy: 'medium',
  minutes: 10,
  bucket: 'today',
  repeat: 'none',
  createdAt: `${on}T09:00:00.000Z`,
  completedAt: `${on}T12:00:00.000Z`,
  completedOn: on,
  ...extra,
});
const days = (...offsets: number[]) => new Set(offsets.map((o) => addDays(TODAY, o)));

describe('drops and levels', () => {
  it('gives every win 2 drops, plus 1 for Charged and 1 for the focus timer', () => {
    expect(dropsFor({ energy: 'low' })).toBe(2);
    expect(dropsFor({ energy: 'medium' })).toBe(2);
    expect(dropsFor({ energy: 'high' })).toBe(3);
    expect(dropsFor({ energy: 'low', focused: true })).toBe(3);
    expect(dropsFor({ energy: 'high', focused: true })).toBe(4);
  });

  it('counts only finished tasks and keeps banked drops', () => {
    const open: Task = { ...win(TODAY), completedAt: undefined, completedOn: undefined };
    expect(totalDrops([win(TODAY), open], 5)).toBe(7);
  });

  it('starts as a seed and grows through each stage', () => {
    expect(levelFor(0)).toMatchObject({ level: 1, name: 'Seed', into: 0, nextName: 'Sprout' });
    expect(levelFor(3).level).toBe(1);
    expect(levelFor(4)).toMatchObject({ level: 2, name: 'Sprout', into: 0 });
    expect(levelFor(11).progress).toBeCloseTo(7 / 8);
    STAGE_DROPS.forEach((need, i) => expect(levelFor(need).level).toBe(i + 1));
  });

  it('keeps growing past the last named stage', () => {
    const top = STAGE_DROPS[STAGE_DROPS.length - 1];
    expect(levelFor(top)).toMatchObject({ level: 15, name: 'Grove', span: 100 });
    expect(levelFor(top + 250)).toMatchObject({ level: 17, name: 'Grove 3', into: 50 });
  });

  it('never has progress outside 0..1', () => {
    for (let d = 0; d < 1200; d += 7) {
      const l = levelFor(d);
      expect(l.progress).toBeGreaterThanOrEqual(0);
      expect(l.progress).toBeLessThan(1);
    }
  });
});

describe('rhythm with rest days', () => {
  it('is zero with nothing done', () => {
    expect(rhythm(new Set(), TODAY)).toEqual({ days: 0, rests: 0, today: false });
  });

  it("doesn't count today against you before you've done anything", () => {
    expect(rhythm(days(-1, -2, -3), TODAY)).toMatchObject({ days: 3, rests: 0, today: false });
    expect(rhythm(days(0, -1, -2), TODAY)).toMatchObject({ days: 3, today: true });
  });

  it('bridges a weekend off with rest days', () => {
    // Done every day except two in a row.
    const r = rhythm(days(0, -1, -2, -5, -6, -7), TODAY);
    expect(r).toMatchObject({ days: 6, rests: 2 });
  });

  it('allows at most two rest days in any 7 days', () => {
    // Gaps on -1, -3 and -5 fall within one week: the third ends the rhythm there.
    const r = rhythm(days(0, -2, -4, -6, -8), TODAY);
    expect(r.days).toBe(3);
    expect(r.rests).toBe(2);
  });

  it('does not count rest days from before the first win of the rhythm', () => {
    const r = rhythm(days(0, -1), TODAY);
    expect(r).toEqual({ days: 2, rests: 0, today: true });
  });

  it('remembers the longest rhythm', () => {
    const d = days(-20, -19, -18, -17, -16, 0);
    expect(longestRhythm(d)).toBe(5);
    expect(longestRhythm(new Set())).toBe(0);
  });

  it('handles a year of history quickly', () => {
    const big = new Set(Array.from({ length: 365 }, (_, i) => addDays(TODAY, -i * 2)));
    const t = Date.now();
    longestRhythm(big);
    expect(Date.now() - t).toBeLessThan(2000);
  });
});

describe('daily goal', () => {
  it('counts wins per day and days that reached the goal', () => {
    const ws = [win(TODAY), win(TODAY), win(TODAY), win(addDays(TODAY, -1))];
    expect(winsOn(ws, TODAY)).toBe(3);
    expect(goalDays(ws, 3)).toBe(1);
    expect(goalDays(ws, 1)).toBe(2);
    expect(activeDays(ws).size).toBe(2);
  });
});

describe('keepsakes', () => {
  it('finds nothing before the first win', () => {
    expect(earned([], 3, TODAY)).toEqual([]);
  });

  it('notices the small moments', () => {
    const ws = [
      win(TODAY, { energy: 'low' }),
      win(TODAY, { energy: 'high', focused: true }),
      win(TODAY, { isStep: true }),
      // Ticked today, but logged for yesterday.
      win(addDays(TODAY, -1), { completedAt: `${TODAY}T12:00:00.000Z` }),
    ];
    const ids = earned(ws, 3, TODAY);
    for (const id of ['first-win', 'gentle-win', 'big-lift', 'in-the-flow', 'tiny-step', 'kind-memory', 'full-cup'])
      expect(ids).toContain(id);
    expect(ids).not.toContain('deep-water');
    expect(ids).not.toContain('wins-10');
  });

  it('recognises a weekend win and coming back after a break', () => {
    const ids = earned([win('2026-12-05'), win('2026-12-12')], 3, TODAY);
    expect(ids).toContain('weekend');
    expect(ids).toContain('welcome-back');
  });

  it('counts wins and rhythms', () => {
    const ws = Array.from({ length: 12 }, (_, i) => win(addDays(TODAY, -i)));
    const ids = earned(ws, 3, TODAY);
    expect(ids).toEqual(expect.arrayContaining(['wins-10', 'rhythm-3', 'rhythm-7']));
    expect(ids).not.toContain('rhythm-30');
  });

  it('every keepsake has a title, a hint and a unique id', () => {
    const ids = new Set(KEEPSAKES.map((k) => k.id));
    expect(ids.size).toBe(KEEPSAKES.length);
    for (const k of KEEPSAKES) {
      expect(k.title.length).toBeGreaterThan(2);
      expect(k.hint).not.toMatch(/streak|don't lose|miss/i);
    }
  });

  it('cheers kindly', () => {
    for (let i = 0; i < 12; i++) expect(cheer(i)).toMatch(/\.$/);
  });
});
