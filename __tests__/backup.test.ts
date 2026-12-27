import { makeBackup, parseBackup } from '../src/lib/backup';
import type { Task } from '../src/lib/types';
import { DEFAULT_SETTINGS } from '../src/store/useStore';

const task: Task = {
  id: 'a',
  title: 'Water plants',
  energy: 'low',
  minutes: 5,
  bucket: 'today',
  repeat: 'weekly',
  plannedFor: '2026-12-23',
  createdAt: '2026-12-20T00:00:00Z',
};

describe('backup', () => {
  it('round-trips tasks', () => {
    const text = JSON.stringify(makeBackup([task], DEFAULT_SETTINGS, new Date('2026-12-23T00:00:00Z')));
    const b = parseBackup(text);
    expect(b.tasks).toEqual([task]);
    expect(b.exportedAt).toBe('2026-12-23T00:00:00.000Z');
  });
  it('rejects files that are not backups', () => {
    expect(() => parseBackup('not json')).toThrow("isn't a readable backup");
    expect(() => parseBackup('{"app":"other"}')).toThrow("isn't an Ebbly backup");
    expect(() => parseBackup('{"app":"ebbly","version":1}')).toThrow('no tasks');
    expect(() => parseBackup('{"app":"ebbly","version":99,"tasks":[]}')).toThrow('newer version');
  });
  it('cleans bad fields and drops broken or duplicate tasks', () => {
    const b = parseBackup(
      JSON.stringify({
        app: 'ebbly',
        version: 1,
        tasks: [
          { id: 'x', title: 'ok', energy: 'weird', minutes: -4, bucket: 'nope', repeat: 'hourly', plannedFor: 'bad' },
          { id: 'x', title: 'duplicate' },
          { id: '', title: 'no id' },
          { id: 'y', title: '   ' },
          null,
          { id: 'z', title: 'done', completedAt: '2026-12-01T10:00:00Z' },
        ],
      }),
    );
    expect(b.tasks).toHaveLength(2);
    expect(b.tasks[0]).toMatchObject({ energy: 'medium', minutes: null, bucket: 'inbox', repeat: 'none' });
    expect(b.tasks[0].plannedFor).toBeUndefined();
    expect(b.tasks[1].completedOn).toBe('2026-12-01');
  });

  it('keeps the plant progress and cleans anything odd in it', () => {
    const text = JSON.stringify({
      app: 'ebbly',
      version: 1,
      exportedAt: '2026-12-01T00:00:00.000Z',
      tasks: [{ id: 'a', title: 'A', focused: true, isStep: true, completedOn: '2026-12-01' }],
      progress: { banked: 7.6, bestRhythm: -3, found: { 'first-win': '2026-12-01', bad: 42, worse: 'yesterday' } },
    });
    const b = parseBackup(text);
    expect(b.progress).toEqual({ banked: 7, found: { 'first-win': '2026-12-01' } });
    expect(b.tasks[0]).toMatchObject({ focused: true, isStep: true });
  });

  it('reads backups made before progress existed', () => {
    const b = parseBackup(JSON.stringify({ app: 'ebbly', version: 1, exportedAt: 'x', tasks: [] }));
    expect(b.progress).toBeUndefined();
  });
});
