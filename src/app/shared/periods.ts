import { sinceFirstValue } from './bars';
import type { Bar } from './components/bar-chart';
import { DAY_MS } from './dates';
import { locale } from './i18n/i18n';

const CHART_MONTHS = 12;

/** How many of these times are in the last days. */
export function countSince(times: string[], days: number, now = Date.now()): number {
  return times.filter((time) => Date.parse(time) > now - days * DAY_MS).length;
}

/** How often each value occurs. */
export function countBy<T>(values: T[]): [T, number][] {
  const counts = new Map<T, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts];
}

/** One bar for each of the last months, the oldest first. */
export function countByMonth(times: string[], months: number, now = new Date()): Bar[] {
  const monthOf = (date: Date) => date.getFullYear() * 12 + date.getMonth();
  const current = monthOf(now);
  const counts = new Array<number>(months).fill(0);
  for (const time of times) {
    const age = current - monthOf(new Date(time));
    if (age >= 0 && age < months) counts[months - 1 - age]++;
  }
  return counts.map((value, index) => ({
    label: new Date(now.getFullYear(), now.getMonth() - months + 1 + index).toLocaleDateString(
      locale(),
      {
        month: 'short',
        year: 'numeric',
      },
    ),
    value,
  }));
}

/** For charts: a bar for each month of the last year, without the empty ones before the first value. */
export const recentMonths = (times: string[]): Bar[] =>
  sinceFirstValue(countByMonth(times, CHART_MONTHS));

/** A day without a time, e.g. 2026-01-31. */
export const formatDay = (day: string): string =>
  new Date(day).toLocaleDateString(locale(), { day: 'numeric', month: 'short', timeZone: 'UTC' });
