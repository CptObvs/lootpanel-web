import { locale } from './i18n/i18n';

export const formatNumber = (value: number): string => value.toLocaleString(locale());

/** With a sign, e.g. "+420". */
export const formatChange = (value: number): string =>
  value.toLocaleString(locale(), { signDisplay: 'exceptZero' });

export const sum = (values: number[]): number => values.reduce((total, value) => total + value, 0);
