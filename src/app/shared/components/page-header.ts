import { Component, input } from '@angular/core';

/** Title of a page; its main actions go inside the element. */
@Component({
  selector: 'app-page-header',
  host: { class: 'mb-6 block' },
  template: `
    <div class="flex items-center justify-between gap-3">
      <h1 class="min-w-0 text-2xl leading-8 font-bold tracking-tight">{{ title() }}</h1>
      <div class="flex shrink-0 items-center gap-2 empty:hidden"><ng-content /></div>
    </div>
    @if (alert() || description()) {
      <p class="flex flex-wrap items-baseline gap-x-3 text-sm text-muted">
        @if (alert()) {
          <strong class="text-base font-semibold text-ink">{{ alert() }}</strong>
        }
        {{ description() }}
      </p>
    }
  `,
})
export class PageHeader {
  readonly title = input.required<string>();
  readonly description = input('');
  /** What the user has to do, before the description. */
  readonly alert = input('');
}
