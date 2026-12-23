import { addDays, daysBetween, friendlyDay, greeting, isWeekend, parseLocalDate, toLocalDate } from '../src/lib/dates';

describe('dates', () => {
  it('formats local dates with padding', () => {
    expect(toLocalDate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
  it('adds days across month and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  });
  it('survives daylight saving changes', () => {
    // Noon anchoring keeps DST shifts from skipping or repeating a day.
    let d = '2026-03-01';
    for (let i = 0; i < 60; i++) d = addDays(d, 1);
    expect(d).toBe('2026-04-30');
  });
  it('knows weekends', () => {
    expect(isWeekend('2026-12-26')).toBe(true); // Saturday
    expect(isWeekend('2026-12-27')).toBe(true);
    expect(isWeekend('2026-12-28')).toBe(false);
  });
  it('counts days between', () => {
    expect(daysBetween('2026-12-20', '2026-12-23')).toBe(3);
    expect(daysBetween('2026-12-23', '2026-12-20')).toBe(-3);
  });
  it('gives friendly day names', () => {
    expect(friendlyDay('2026-12-23', '2026-12-23')).toBe('Today');
    expect(friendlyDay('2026-12-22', '2026-12-23')).toBe('Yesterday');
    expect(friendlyDay('2026-12-24', '2026-12-23')).toBe('Tomorrow');
    expect(friendlyDay('2026-12-01', '2026-12-23')).not.toBe('Today');
  });
  it('parses back to the same date', () => {
    expect(toLocalDate(parseLocalDate('2026-07-04'))).toBe('2026-07-04');
  });
  it('greets by time of day', () => {
    expect(greeting(3)).toBe('Still up?');
    expect(greeting(9)).toBe('Good morning');
    expect(greeting(14)).toBe('Good afternoon');
    expect(greeting(19)).toBe('Good evening');
    expect(greeting(23)).toBe('Winding down');
  });
});
