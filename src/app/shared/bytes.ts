import { locale } from './i18n/i18n';

const UNITS = ['B', 'KB', 'MB', 'GB', 'TB'];
const UNIT_SIZE = 1024;

/** E.g. "512 MB" or "1.5 GB". */
export function formatBytes(bytes: number): string {
  let value = bytes;
  let unit = 0;
  while (value >= UNIT_SIZE && unit < UNITS.length - 1) {
    value /= UNIT_SIZE;
    unit++;
  }
  return `${value.toLocaleString(locale(), { maximumFractionDigits: value < 10 ? 1 : 0 })} ${UNITS[unit]}`;
}

export const formatPercent = (percent: number): string =>
  (percent / 100).toLocaleString(locale(), { style: 'percent', maximumFractionDigits: 1 });
