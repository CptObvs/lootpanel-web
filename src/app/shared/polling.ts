import { DestroyRef, inject } from '@angular/core';
import type { LastingResource } from './lasting-resource';

/**
 * Load the resource again regularly, but only while the browser tab is visible. Skips a turn while
 * an answer is pending. Only call it where Angular can inject.
 */
export function pollWhileVisible(
  { isLoading, reload }: Pick<LastingResource<unknown>, 'isLoading' | 'reload'>,
  intervalMs: number,
): void {
  const poll = () => {
    if (document.visibilityState === 'visible' && !isLoading()) reload();
  };
  const timer = setInterval(poll, intervalMs);
  document.addEventListener('visibilitychange', poll);
  inject(DestroyRef).onDestroy(() => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', poll);
  });
}
