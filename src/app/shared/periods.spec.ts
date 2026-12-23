import { countByMonth, countSince } from './periods';

describe('periods', () => {
  const now = new Date(2026, 1, 15, 12);

  it('counts per month, also across years', () => {
    const times = [new Date(2026, 1, 1), new Date(2025, 11, 31), new Date(2025, 11, 1)];
    const bars = countByMonth(
      [...times, new Date(2025, 10, 30)].map((time) => time.toISOString()),
      3,
      now,
    );
    expect(bars.map(({ value }) => value)).toEqual([2, 0, 1]);
    expect(bars[0].label).toContain('2025');
  });

  it('counts recent times', () => {
    const times = [new Date(2026, 1, 14), new Date(2026, 1, 1)].map((time) => time.toISOString());
    expect(countSince(times, 7, now.getTime())).toBe(1);
  });
});
