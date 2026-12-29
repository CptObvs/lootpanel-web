import { Component, input } from '@angular/core';

/** The one big number of a bot's card. How it has changed goes inside the element. */
@Component({
  selector: 'app-card-figure',
  host: { class: 'flex flex-wrap items-baseline gap-x-2 tabular-nums' },
  template: `
    <span class="text-3xl font-bold tracking-tight">{{ value() }}</span>
    <span class="text-sm text-muted">{{ label() }}</span>
    <span class="ml-auto text-sm font-semibold text-good empty:hidden"><ng-content /></span>
  `,
})
export class CardFigure {
  readonly value = input.required<string | number>();
  readonly label = input.required<string>();
}
