import { locale } from './i18n/i18n';

export const formatDateTime = (iso: string | Date): string =>
  new Date(iso).toLocaleString(locale(), { dateStyle: 'medium', timeStyle: 'short' });
export const formatTime = (iso: string): string =>
  new Date(iso).toLocaleTimeString(locale(), { timeStyle: 'short' });
export const formatDate = (iso: string): string =>
  new Date(iso).toLocaleDateString(locale(), { dateStyle: 'medium' });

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
