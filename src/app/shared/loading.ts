import type { WritableSignal } from '@angular/core';

/** Set the signal to true until the action is done. */
export function trackLoading<T>(loading: WritableSignal<boolean>, action: Promise<T>): Promise<T> {
  loading.set(true);
  return action.finally(() => loading.set(false));
}
