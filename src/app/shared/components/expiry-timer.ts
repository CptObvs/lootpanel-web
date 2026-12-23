import { Component, computed, input } from '@angular/core';
import { t } from '../i18n/i18n';
import { injectNow } from '../clock';
import { formatDuration } from '../dates';

const URGENT_BELOW_MS = 3_600_000;

@Component({
  selector: 'app-expiry-timer',
  template: `
    @if (remaining(); as r) {
      <span [class]="r.expired ? 'text-bad' : r.urgent ? 'text-warn' : 'text-muted'">
        {{ r.text }}
      </span>
    }
  `,
})
export class ExpiryTimer {
  protected readonly t = t;
  readonly expiresAt = input.required<string>();

  private readonly now = injectNow();

  protected readonly remaining = computed(() => {
    const diff = new Date(this.expiresAt()).getTime() - this.now();
    if (diff <= 0) return { text: t().codes.expired, expired: true, urgent: false };
    return { text: formatDuration(diff), expired: false, urgent: diff < URGENT_BELOW_MS };
  });
}
