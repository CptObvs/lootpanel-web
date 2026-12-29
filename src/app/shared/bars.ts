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
