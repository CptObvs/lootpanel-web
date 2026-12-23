import { Component, computed, inject, input } from '@angular/core';
import { t } from '../i18n/i18n';
import { ClipboardService } from '../clipboard.service';
import { Button } from './button';
import { Icon } from './icon';

@Component({
  selector: 'app-copyable-code',
  imports: [Button, Icon],
  host: { class: 'flex items-center gap-2' },
  template: `
    <code class="min-w-0 rounded-md bg-raised px-2 py-1.5 font-mono text-xs break-all select-all">{{
      text()
    }}</code>
    <app-button
      variant="ghost"
      [label]="copied() ? t().common.copied : t().common.copy"
      (click)="clipboard.copy(text())"
      ><app-icon [name]="copied() ? 'check' : 'copy'"
    /></app-button>
  `,
})
export class CopyableCode {
  protected readonly t = t;
  protected readonly clipboard = inject(ClipboardService);
  readonly text = input.required<string>();
  protected readonly copied = computed(() => this.clipboard.copied() === this.text());
}
