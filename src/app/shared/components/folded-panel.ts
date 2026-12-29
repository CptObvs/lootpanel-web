import { Component, input } from '@angular/core';
import { Icon } from './icon';

/** A panel that is closed until somebody needs it. Its content goes inside the element. */
@Component({
  selector: 'app-folded-panel',
  imports: [Icon],
  host: { class: 'panel block' },
  template: `
    <details class="group">
      <summary
        class="flex min-h-14 list-none items-center gap-2 rounded-xl px-4 hover:text-brand [&::-webkit-details-marker]:hidden"
      >
        <app-icon
          name="chevron-right"
          class="text-muted transition-transform duration-150 group-open:rotate-90"
        />
        <h2 class="panel-title">{{ title() }}</h2>
        @if (note()) {
          <span class="tag tabular-nums">{{ note() }}</span>
        }
      </summary>
      <ng-content />
    </details>
  `,
})
export class FoldedPanel {
  readonly title = input.required<string>();
  /** Short text next to the title, such as a count. */
  readonly note = input<string | number>('');
}
