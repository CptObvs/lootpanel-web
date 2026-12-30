import { calendarOf, countByMonth, countSince } from './periods';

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

describe('calendarOf', () => {
  it('starts on a Monday and ends today', () => {
    const now = new Date(2026, 3, 1, 12); // A Wednesday, after the change of the clock.
    const drop = (day: number, hour: number) => new Date(2026, 2, day, hour).toISOString();
    const days = calendarOf([drop(29, 0), drop(29, 23), drop(2, 5)], 2, now);
    expect(days).toHaveLength(10);
    expect(days[0]).toEqual({ day: '2026-03-23', count: 0 });
    expect(days[6]).toEqual({ day: '2026-03-29', count: 2 });
    expect(days.at(-1)).toEqual({ day: '2026-04-01', count: 0 });
  });
});
