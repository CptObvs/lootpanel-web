import { Component, computed, inject, input } from '@angular/core';
import { injectNow } from '../clock';
import { DAY_MS, formatDuration } from '../dates';
import { t } from '../i18n/i18n';
import { InstanceList } from '../instance-list';
import type { Instance } from '../miner-types';

const SOON_MS = 3 * DAY_MS;

/** When a running bot stops by itself, and a button that gives it the full time again. */
@Component({
  selector: 'app-time-left',
  host: { class: 'flex items-center gap-2 text-xs' },
  template: `
    @if (left() !== null) {
      <span class="tabular-nums" [class]="soon() ? 'text-warn' : 'text-muted'">{{
        t().bot.timeLeft(duration())
      }}</span>
      @if (extendable() || soon()) {
        <button
          type="button"
          class="button button-secondary h-8 px-2.5 text-xs pointer-coarse:h-10"
          [disabled]="list.isBusy(instance().id)"
          (click)="list.control(instance().id, 'extend')"
        >
          {{ t().bot.extend }}
        </button>
      }
    } @else if (expired()) {
      <span class="text-muted">{{ t().bot.expired }}</span>
    }
  `,
})
export class TimeLeft {
  protected readonly t = t;
  protected readonly list = inject(InstanceList);
  readonly instance = input.required<Instance>();
  /** Offer the button all the time, not only shortly before the end. */
  readonly extendable = input(false);

  private readonly now = injectNow();
  protected readonly left = computed(() => {
    const { status, expires_at } = this.instance();
    if (status !== 'running' || !expires_at) return null;
    return Math.max(0, new Date(expires_at).getTime() - this.now());
  });
  protected readonly expired = computed(() => {
    const { status, expires_at, last_stopped_at } = this.instance();
    if (status !== 'stopped' || !expires_at || !last_stopped_at) return false;
    return new Date(expires_at) <= new Date(last_stopped_at);
  });
  protected readonly soon = computed(() => (this.left() ?? Infinity) < SOON_MS);
  protected readonly duration = computed(() => formatDuration(this.left() ?? 0));
}
