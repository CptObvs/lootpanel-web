import { locale } from './i18n/i18n';

export const formatNumber = (value: number): string => value.toLocaleString(locale());

/** For numbers that grow without a limit, e.g. "1.23M". */
export const formatShort = (value: number): string => {
  if (value < 1_000_000) {
    const digits = value < 10 ? 1 : 0;
    // Rounded down, otherwise a price looks affordable too early.
    return (Math.floor(value * 10 ** digits + 1e-6) / 10 ** digits).toLocaleString(locale());
  }
  const step = 10 ** (Math.floor(Math.log10(value)) - 2);
  return (Math.floor(value / step + 1e-6) * step).toLocaleString(locale(), {
    // Beyond that, no language has a short word.
    notation: value < 1e15 ? 'compact' : 'scientific',
    minimumSignificantDigits: 3,
    maximumSignificantDigits: 3,
  });
};

/** E.g. "×1.5". */
export const formatFactor = (value: number): string =>
  `×${formatNumber(Math.round(value * 100) / 100)}`;

/** With a sign, e.g. "+420". */
export const formatChange = (value: number): string =>
  value.toLocaleString(locale(), { signDisplay: 'exceptZero' });

export const sum = (values: number[]): number => values.reduce((total, value) => total + value, 0);
