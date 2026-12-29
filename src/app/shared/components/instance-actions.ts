import { booleanAttribute, Component, computed, inject, input, signal } from '@angular/core';
import { t } from '../i18n/i18n';
import { InstanceList } from '../instance-list';
import { STATUS_STYLE } from '../instance-status';
import { botTypeInfo, type Instance, instanceName } from '../miner-types';
import { Button } from './button';
import { ConfirmDialog } from './confirm-dialog';
import { Icon } from './icon';

/** Buttons to start, stop, restart and delete an instance of the page's InstanceList. */
@Component({
  selector: 'app-instance-actions',
  imports: [Button, ConfirmDialog, Icon],
  host: { class: 'flex items-center gap-2' },
  template: `
    @if (removed()) {
      <!-- It can only be deleted. -->
    } @else if (transitional()) {
      <app-button variant="secondary" [loading]="true">{{
        t().status[instance().status]
      }}</app-button>
    } @else if (instance().status === 'running') {
      @if (!withNotices() || !(instance().restart_required || instance().update_available)) {
        <app-button
          variant="secondary"
          [label]="t().bot.restart"
          [disabled]="busy()"
          (click)="list.control(instance().id, 'restart')"
          ><app-icon name="refresh"
        /></app-button>
      }
      <app-button
        variant="secondary"
        [disabled]="busy()"
        (click)="list.control(instance().id, 'stop')"
        >{{ t().bot.stop }}</app-button
      >
    } @else {
      @if (startsByItself()) {
        <app-button
          variant="secondary"
          [disabled]="busy()"
          (click)="list.control(instance().id, 'stop')"
          >{{ t().bot.stop }}</app-button
        >
      }
      <!-- While it watches for drops, there is nothing to do for the bot itself. -->
      @if (!instance().waits_for_drops) {
        <app-button
          [variant]="prominent() && !startsLater() && !startsByItself() ? 'primary' : 'secondary'"
          [disabled]="busy()"
          (click)="list.control(instance().id, 'start')"
          >{{ t().bot.start }}</app-button
        >
      }
    }
    @if (deletable() || removed()) {
      <app-button
        variant="ghost"
        [label]="t().bot.delete"
        [disabled]="busy() || instance().status === 'starting'"
        (click)="confirmingDelete.set(true)"
        ><app-icon name="trash"
      /></app-button>
    }

    @if (confirmingDelete()) {
      <app-confirm-dialog
        [title]="t().bot.deleteTitle(name(), owner())"
        [message]="t().bot.deleteText"
        [action]="t().common.delete"
        (confirmed)="list.delete(instance().id)"
        (close)="confirmingDelete.set(false)"
      />
    }
  `,
})
export class InstanceActions {
  protected readonly t = t;
  protected readonly list = inject(InstanceList);

  readonly instance = input.required<Instance>();
  readonly deletable = input(true);
  /** Starting is the main action of the page or card. */
  readonly prominent = input(true);
  /** The notices are next to it, and have their own button when the bot needs a restart. */
  readonly withNotices = input(false, { transform: booleanAttribute });

  protected readonly transitional = computed(
    () => STATUS_STYLE[this.instance().status].transitional,
  );
  protected readonly busy = computed(() => this.list.isBusy(this.instance().id));
  protected readonly removed = computed(() => botTypeInfo(this.instance().miner_type).removed);
  protected readonly startsByItself = computed(
    () => this.instance().waits_for_drops || !!this.instance().retry_at,
  );
  /** Starting comes after the logins, which are the next step instead. */
  protected readonly startsLater = computed(
    () =>
      !!botTypeInfo(this.instance().miner_type).hasStoreLogins && !this.instance().last_started_at,
  );
  protected readonly name = computed(() => instanceName(this.instance()));
  /** Null for users, who only see their own bots. */
  protected readonly owner = computed(() => this.list.ownerName(this.instance()));
  protected readonly confirmingDelete = signal(false);
}
