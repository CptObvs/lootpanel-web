import { type Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { interval, map } from 'rxjs';

const TICK_MS = 1_000;

/** The current time, updated every second. Only call it where Angular can inject. */
export const injectNow = (): Signal<number> =>
  toSignal(interval(TICK_MS).pipe(map(() => Date.now())), { initialValue: Date.now() });
