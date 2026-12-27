import { formatElapsed } from '../src/lib/format';
import { pickMessage } from '../src/lib/nudge';

describe('formatElapsed', () => {
  it('formats minutes and hours', () => {
    expect(formatElapsed(0)).toBe('0:00');
    expect(formatElapsed(65)).toBe('1:05');
    expect(formatElapsed(3600 + 125)).toBe('1:02:05');
    expect(formatElapsed(-5)).toBe('0:00');
  });
});

describe('nudge copy', () => {
  it('never mentions overdue or counts', () => {
    for (let i = 0; i < 14; i++) {
      const m = pickMessage(i);
      expect(m).not.toMatch(/overdue|late|behind|\d+ tasks/i);
    }
  });
});
