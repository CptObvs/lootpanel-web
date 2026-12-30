import { Component, input } from '@angular/core';
import { t } from '../i18n/i18n';
import { Icon } from './icon';

/** Settings that few need, closed at first. Tells how many of them the user has changed. */
@Component({
  selector: 'app-more-options',
  imports: [Icon],
  host: { class: 'block' },
  template: `
    <details class="group border-t border-line pt-2">
      <summary
        class="flex min-h-9 list-none items-center gap-1.5 text-sm font-medium hover:text-brand pointer-coarse:min-h-11 [&::-webkit-details-marker]:hidden"
      >
        <app-icon
          name="chevron-right"
          class="text-muted transition-transform duration-150 group-open:rotate-90"
        />
        {{ t().options.more }}
        @if (changed()) {
          <span class="tag ml-auto">{{ t().options.changed(changed()) }}</span>
        }
      </summary>
      <div class="space-y-4 pt-3"><ng-content /></div>
    </details>
  `,
})
export class MoreOptions {
  protected readonly t = t;
  readonly changed = input(0);
}
