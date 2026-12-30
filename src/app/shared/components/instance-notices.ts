import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatTime } from '../dates';
import { t, translateServerMessage } from '../i18n/i18n';
import { InstanceList } from '../instance-list';
import { botTypeInfo, type Instance } from '../miner-types';
import { Button } from './button';
import { Icon } from './icon';

/** What the user should know about an instance's status, if there is anything. */
@Component({
  selector: 'app-instance-notices',
  imports: [Button, Icon, RouterLink],
  host: { class: 'flex flex-col gap-2 text-sm empty:hidden' },
  template: `
    @if (removed()) {
      <p class="text-warn">{{ t().bot.removed }}</p>
    }
    @if (instance().status === 'starting' && !instance().last_started_at) {
      <p class="text-muted" role="status">{{ t().bot.firstStart }}</p>
    }
    @if (instance().crashing) {
      <p class="flex items-start gap-1.5 text-bad" role="alert">
        <app-icon name="alert" class="mt-0.5" />
        <span
          >{{ t().bot.crashing }}
          <a [routerLink]="['/instances', instance().id]" fragment="console" class="link">{{
            t().bot.showConsole
          }}</a></span
        >
      </p>
    }
    @if (instance().idle_since; as since) {
      <div class="flex flex-wrap items-center justify-between gap-3">
        <p class="min-w-0 flex-1 basis-48 text-warn" role="status">
          {{ t().bot.idle(formatTime(since)) }}
        </p>
        @if (!instance().restart_required && !instance().update_available) {
          <app-button
            variant="secondary"
            [disabled]="list.isBusy(instance().id)"
            (click)="list.control(instance().id, 'restart')"
            >{{ t().bot.restart }}</app-button
          >
        }
      </div>
    }
    @if (instance().status === 'stopped' && instance().last_error; as lastError) {
      <div class="flex flex-wrap items-center justify-between gap-3">
        <p
          class="flex min-w-0 flex-1 basis-48 items-start gap-1.5"
          [class]="instance().retry_at ? 'text-warn' : 'text-bad'"
          role="alert"
        >
          <app-icon name="alert" class="mt-0.5" />
          <span class="min-w-0 break-words"
            >{{ translate(lastError) }}
            @if (instance().retry_at; as time) {
              {{ t().bot.retriesAt(formatTime(time)) }}
            }
          </span>
        </p>
        @if (!removed()) {
          <app-button
            [variant]="instance().retry_at ? 'secondary' : 'primary'"
            [disabled]="list.isBusy(instance().id)"
            (click)="list.control(instance().id, 'start')"
            >{{ instance().retry_at ? t().bot.tryNow : t().bot.startAgain }}</app-button
          >
        }
      </div>
    } @else if (expired()) {
      <div class="flex items-center justify-between gap-3">
        <p class="text-muted">{{ t().bot.expired }}</p>
        <app-button
          variant="secondary"
          [disabled]="list.isBusy(instance().id)"
          (click)="list.control(instance().id, 'start')"
          >{{ t().bot.startAgain }}</app-button
        >
      </div>
    }
    @if (
      instance().status === 'running' &&
      (instance().restart_required || instance().update_available)
    ) {
      <div class="flex items-center justify-between gap-3" role="status">
        <span class="text-warn">{{
          instance().restart_required ? t().bot.changesPending : t().bot.updatePending
        }}</span>
        <button
          type="button"
          class="button button-secondary h-8 px-2.5 text-xs pointer-coarse:h-10"
          [disabled]="list.isBusy(instance().id)"
          (click)="list.control(instance().id, 'restart')"
        >
          {{ t().bot.restart }}
        </button>
      </div>
    }
  `,
})
export class InstanceNotices {
  protected readonly t = t;
  protected readonly formatTime = formatTime;
  protected readonly translate = translateServerMessage;
  protected readonly list = inject(InstanceList);
  readonly instance = input.required<Instance>();
  protected readonly removed = computed(() => botTypeInfo(this.instance().miner_type).removed);
  /** The bot has stopped because its time was over, not because the user wanted it. */
  protected readonly expired = computed(() => {
    const { status, expires_at, last_stopped_at } = this.instance();
    if (status !== 'stopped' || !expires_at || !last_stopped_at || this.removed()) return false;
    return new Date(expires_at) <= new Date(last_stopped_at);
  });
}
