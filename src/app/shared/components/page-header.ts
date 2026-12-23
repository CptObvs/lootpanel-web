import { Component, input } from '@angular/core';

/** Title of a page; its main actions go inside the element. */
@Component({
  selector: 'app-page-header',
  host: { class: 'mb-6 flex items-center justify-between gap-3' },
  template: `
    <div class="min-w-0">
      <h1 class="text-2xl leading-8 font-bold tracking-tight">{{ title() }}</h1>
      <p class="text-sm text-muted">{{ description() }}</p>
    </div>
    <div class="flex shrink-0 items-center gap-1 empty:hidden"><ng-content /></div>
  `,
})
export class PageHeader {
  readonly title = input.required<string>();
  readonly description = input.required<string>();
}
