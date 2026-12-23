import { formatDuration } from './dates';

describe('dates', () => {
  it('formats durations with two units', () => {
    expect(formatDuration(500)).toBe('0s');
    expect(formatDuration(65_000)).toBe('1m 5s');
    expect(formatDuration(90_000_000)).toBe('1d 1h');
  });
});
