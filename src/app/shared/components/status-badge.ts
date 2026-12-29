import { Component, computed, input } from '@angular/core';
import { t } from '../i18n/i18n';
import { displayedStatus, STATUS_STYLE } from '../instance-status';
import type { Instance } from '../miner-types';

@Component({
  selector: 'app-status-badge',
  template: `
    <span
      role="status"
      [class]="'inline-flex items-center gap-1.5 text-xs font-medium ' + style().badge"
    >
      <span [class]="'size-2 rounded-full ' + style().dot"></span>
      {{ t().status[status()] }}
    </span>
  `,
})
export class StatusBadge {
  readonly instance = input.required<Instance>();
  protected readonly t = t;
  protected readonly status = computed(() => displayedStatus(this.instance()));
  protected readonly style = computed(() => STATUS_STYLE[this.status()]);
}
