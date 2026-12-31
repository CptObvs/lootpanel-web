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

/** In the time zone of the user, e.g. 2026-01-31. */
const dayOf = (date: Date): string =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-');

/** Calendar days from today until a day such as 2026-01-31. Below zero if it is over. */
export const daysUntil = (day: string, now = new Date()): number =>
  Math.round((Date.parse(day) - Date.parse(dayOf(now))) / DAY_MS);

/** The bar with the highest value, or nothing if none is above zero. */
export const bestOf = (bars: Bar[]): Bar | undefined =>
  bars.reduce<Bar | undefined>(
    (best, bar) => (bar.value > (best?.value ?? 0) ? bar : best),
    undefined,
  );

export interface CalendarDay {
  /** E.g. 2026-01-31 */
  day: string;
  count: number;
}

const DAYS_PER_WEEK = 7;
const WEEKS_PER_YEAR = 52;

/** A bar for each day of the last year. */
export const dailyOfYear = (times: string[]): Bar[] =>
  calendarOf(times, WEEKS_PER_YEAR).map(({ day, count }) => ({
    label: formatDay(day),
    value: count,
  }));

/** Every day of the last weeks until today, from a Monday on, with how many of the times it has. */
export function calendarOf(times: string[], weeks: number, now = new Date()): CalendarDay[] {
  const counts = new Map(countBy(times.map((time) => dayOf(new Date(time)))));
  const sinceMonday = (now.getDay() + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK;
  const length = (weeks - 1) * DAYS_PER_WEEK + sinceMonday + 1;
  return Array.from({ length }, (_, index) => {
    // By the calendar, because days with a change of the clock are longer or shorter.
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - length + 1 + index);
    return { day: dayOf(date), count: counts.get(dayOf(date)) ?? 0 };
  });
}
