import { Component, input } from '@angular/core';
import { Icon } from './icon';

@Component({
  selector: 'app-error-view',
  host: { class: 'block' },
  imports: [Icon],
  template: `
    <p
      class="flex items-start gap-2 rounded-md border border-bad/40 bg-bad/10 px-3 py-2 text-sm text-bad"
      role="alert"
    >
      <app-icon name="alert" class="mt-0.5" />
      <span class="min-w-0 break-words">{{ message() }}</span>
    </p>
  `,
})
export class ErrorView {
  readonly message = input.required<string>();
}
