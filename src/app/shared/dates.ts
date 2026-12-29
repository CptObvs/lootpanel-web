import { locale, t } from './i18n/i18n';

export const formatDateTime = (iso: string | Date): string =>
  new Date(iso).toLocaleString(locale(), { dateStyle: 'medium', timeStyle: 'short' });
export const formatTime = (iso: string): string =>
  new Date(iso).toLocaleTimeString(locale(), { timeStyle: 'short' });
export const formatDate = (iso: string): string =>
  new Date(iso).toLocaleDateString(locale(), { dateStyle: 'medium' });

export const MINUTE_MS = 60_000;
export const HOUR_MS = 60 * MINUTE_MS;
export const DAY_MS = 24 * HOUR_MS;
export const HOURS_PER_DAY = 24;
const JUST_NOW_MS = 10 * MINUTE_MS;

/** E.g. "12 hours" or "3 days". A single day stays "24 hours". */
export const formatHours = (hours: number): string =>
  hours > HOURS_PER_DAY && hours % HOURS_PER_DAY === 0
    ? t().codes.days(hours / HOURS_PER_DAY)
    : t().codes.hours(hours);

/** How long ago something was, e.g. "3 hours ago". Null for the last minutes. */
export function formatAgo(iso: string, now = Date.now()): string | null {
  const passed = now - Date.parse(iso);
  if (passed < JUST_NOW_MS) return null;
  const format = new Intl.RelativeTimeFormat(locale());
  if (passed < HOUR_MS) return format.format(-Math.round(passed / MINUTE_MS), 'minute');
  if (passed < DAY_MS) return format.format(-Math.round(passed / HOUR_MS), 'hour');
  return format.format(-Math.round(passed / DAY_MS), 'day');
}

/** The two largest units, e.g. "2d 3h", "5m 12s" or "8s". */
export function formatDuration(milliseconds: number): string {
  const units: [number, string][] = [
    [Math.floor(milliseconds / DAY_MS), 'd'],
    [Math.floor(milliseconds / HOUR_MS) % 24, 'h'],
    [Math.floor(milliseconds / MINUTE_MS) % 60, 'm'],
    [Math.floor(milliseconds / 1000) % 60, 's'],
  ];
  const first = units.findIndex(([value]) => value > 0);
  if (first === -1) return '0s';
  return units
    .slice(first, first + 2)
    .map(([value, unit]) => value + unit)
    .join(' ');
}
