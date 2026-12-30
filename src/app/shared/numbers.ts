import { locale } from './i18n/i18n';

export const formatNumber = (value: number): string => value.toLocaleString(locale());

/** For numbers that grow without a limit, e.g. "1.23M". */
export const formatShort = (value: number): string => {
  if (value < 1_000_000) {
    const digits = value < 10 ? 1 : 0;
    // Rounded down, otherwise a price looks affordable too early.
    return (Math.floor(value * 10 ** digits + 1e-6) / 10 ** digits).toLocaleString(locale());
  }
  return value.toLocaleString(locale(), {
    // Beyond that, no language has a short word.
    notation: value < 1e15 ? 'compact' : 'scientific',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

/** With a sign, e.g. "+420". */
export const formatChange = (value: number): string =>
  value.toLocaleString(locale(), { signDisplay: 'exceptZero' });

export const sum = (values: number[]): number => values.reduce((total, value) => total + value, 0);
