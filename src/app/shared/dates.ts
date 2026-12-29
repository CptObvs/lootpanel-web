import { locale } from './i18n/i18n';

export const formatDateTime = (iso: string | Date): string =>
  new Date(iso).toLocaleString(locale(), { dateStyle: 'medium', timeStyle: 'short' });
export const formatTime = (iso: string): string =>
  new Date(iso).toLocaleTimeString(locale(), { timeStyle: 'short' });
export const formatDate = (iso: string): string =>
  new Date(iso).toLocaleDateString(locale(), { dateStyle: 'medium' });

const JUST_NOW_MS = 10 * 60_000;

/** How long ago something was, e.g. "3 hours ago". Null for the last minutes. */
export function formatAgo(iso: string, now = Date.now()): string | null {
  const passed = now - Date.parse(iso);
  if (passed < JUST_NOW_MS) return null;
  const format = new Intl.RelativeTimeFormat(locale());
  if (passed < 3_600_000) return format.format(-Math.round(passed / 60_000), 'minute');
  if (passed < 86_400_000) return format.format(-Math.round(passed / 3_600_000), 'hour');
  return format.format(-Math.round(passed / 86_400_000), 'day');
}

/** The two largest units, e.g. "2d 3h", "5m 12s" or "8s". */
export function formatDuration(milliseconds: number): string {
  const seconds = Math.floor(milliseconds / 1000);
  const units: [number, string][] = [
    [Math.floor(seconds / 86_400), 'd'],
    [Math.floor(seconds / 3_600) % 24, 'h'],
    [Math.floor(seconds / 60) % 60, 'm'],
    [seconds % 60, 's'],
  ];
  const first = units.findIndex(([value]) => value > 0);
  if (first === -1) return '0s';
  return units
    .slice(first, first + 2)
    .map(([value, unit]) => value + unit)
    .join(' ');
}
