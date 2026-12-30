import type { Bar } from './components/bar-chart';

const MIN_BARS = 6;

/** Without the empty time before the first value, but never too few bars for a chart. */
export const sinceFirstValue = (bars: Bar[]): Bar[] =>
  bars.slice(
    Math.max(
      0,
      Math.min(
        bars.findIndex(({ value }) => value !== 0),
        bars.length - MIN_BARS,
      ),
    ),
  );

/** The corners of a line from 0 to 100 in both directions, for sums of these changes. Empty without any. */
export function risingLine(changes: number[]): string {
  if (changes.every((change) => change === 0)) return '';
  let sum = 0;
  const sums = [0, ...changes.map((change) => (sum += change))];
  const min = Math.min(...sums);
  const size = Math.max(...sums) - min;
  return sums
    .map((value, index) => [(index / changes.length) * 100, 100 - ((value - min) / size) * 100])
    .map((corner) => corner.map((number) => +number.toFixed(1)).join())
    .join(' ');
}
