import { parseQuickAdd } from '../src/lib/parse';

describe('parseQuickAdd', () => {
  it('keeps plain text as the title', () => {
    expect(parseQuickAdd('  call mom  ')).toEqual({ title: 'call mom' });
  });
  it('reads energy, time and list tags anywhere', () => {
    expect(parseQuickAdd('!low email Sam 10m #today')).toEqual({
      title: 'email Sam',
      energy: 'low',
      minutes: 10,
      bucket: 'today',
    });
  });
  it('reads hours', () => {
    expect(parseQuickAdd('deep work 2h !high').minutes).toBe(120);
  });
  it('is case insensitive for tags but keeps title case', () => {
    const r = parseQuickAdd('Fix Bike !HIGH #Later');
    expect(r).toEqual({ title: 'Fix Bike', energy: 'high', bucket: 'later' });
  });
  it('only takes the first of each tag and keeps the rest in the title', () => {
    const r = parseQuickAdd('read 5m 10m !low !high');
    expect(r.minutes).toBe(5);
    expect(r.energy).toBe('low');
    expect(r.title).toBe('read 10m !high');
  });
  it('ignores absurd durations', () => {
    expect(parseQuickAdd('nap 999h').minutes).toBeUndefined();
    expect(parseQuickAdd('nap 0m').minutes).toBeUndefined();
  });
  it('does not treat words with digits as time', () => {
    expect(parseQuickAdd('buy 2 milk').title).toBe('buy 2 milk');
    expect(parseQuickAdd('room 5mins away').minutes).toBe(5);
  });
  it('returns an empty title when only tags are typed', () => {
    expect(parseQuickAdd('!low 5m').title).toBe('');
  });
});
