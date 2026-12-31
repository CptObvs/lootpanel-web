import { afterNextRender, inject, Injector } from '@angular/core';

/**
 * The buttons of a game change with the round, so the keyboard would lose its place. Only call it
 * where Angular can inject.
 */
export function injectFocusKeeper(controls: () => HTMLElement) {
  const injector = inject(Injector);
  let keepsFocus = false;
  return {
    remember(): void {
      keepsFocus = controls().contains(document.activeElement);
    },
    /** Moves the focus to the main button, unless the user has gone somewhere else. */
    restore(): void {
      if (!keepsFocus) return;
      afterNextRender(
        () => {
          if (document.activeElement !== document.body) return;
          const buttons = controls().querySelectorAll<HTMLElement>(
            'app-button button:not([disabled])',
          );
          buttons.item(buttons.length - 1)?.focus({ preventScroll: true });
        },
        { injector },
      );
    },
  };
}
