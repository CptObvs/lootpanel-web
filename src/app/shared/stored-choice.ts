import { signal } from '@angular/core';

/** One of several options, kept in the browser. */
export function storedChoice<T extends string>(key: string, options: readonly T[], fallback: T) {
  const saved = localStorage.getItem(key);
  return stored<T>(key, options.find((option) => option === saved) ?? fallback);
}

/** Any text, kept in the browser. */
export const storedText = (key: string) => stored(key, localStorage.getItem(key) ?? '');

function stored<T extends string>(key: string, start: T) {
  const current = signal(start);
  return {
    value: current.asReadonly(),
    set: (value: T): void => {
      localStorage.setItem(key, value);
      current.set(value);
    },
  };
}
