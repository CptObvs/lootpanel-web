import { signal } from '@angular/core';

/** One of several options, kept in the browser. */
export function storedChoice<T extends string>(key: string, options: readonly T[], fallback: T) {
  const saved = localStorage.getItem(key);
  const current = signal<T>(options.find((option) => option === saved) ?? fallback);
  return {
    value: current.asReadonly(),
    set: (value: T): void => {
      localStorage.setItem(key, value);
      current.set(value);
    },
  };
}
