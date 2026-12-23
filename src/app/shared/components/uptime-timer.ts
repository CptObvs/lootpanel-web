import { Component, computed, input } from '@angular/core';
import { t } from '../i18n/i18n';
import { injectNow } from '../clock';
import { formatDuration } from '../dates';

@Component({
  selector: 'app-uptime-timer',
  template: `
    @if (uptime()) {
      <span class="text-xs whitespace-nowrap text-muted tabular-nums">{{
        t().bot.up(uptime()!)
      }}</span>
    }
  `,
})
export class UptimeTimer {
  protected readonly t = t;
  readonly startedAt = input.required<string | null>();
  readonly isRunning = input.required<boolean>();

  private readonly now = injectNow();

  protected readonly uptime = computed(() => {
    const startedAt = this.startedAt();
    if (!this.isRunning() || !startedAt) return null;
    return formatDuration(Math.max(0, this.now() - new Date(startedAt).getTime()));
  });
}
