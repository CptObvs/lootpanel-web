import { Component, computed, inject, input, signal } from '@angular/core';
import { t } from '../i18n/i18n';
import { InstanceList } from '../instance-list';
import { botTypeInfo, type Instance, instanceName } from '../miner-types';
import { ActionMenu } from './action-menu';
import { ConfirmDialog } from './confirm-dialog';
import { PowerSwitch } from './power-switch';

/** Everything that can be done with an instance of the page's InstanceList. */
@Component({
  selector: 'app-instance-actions',
  imports: [ActionMenu, ConfirmDialog, PowerSwitch],
  host: { class: 'flex items-center gap-2' },
  template: `
    <app-power-switch [instance]="instance()" />
    <app-action-menu [label]="t().admin.actionsFor(name())">
      @if (list.isOwn(instance())) {
        <button
          type="button"
          [disabled]="busy()"
          (click)="list.pin(instance().id, !instance().pinned)"
        >
          {{ instance().pinned ? t().bot.unpin : t().bot.pin }}
        </button>
      }
      @if (instance().status === 'running' && !removed()) {
        <button type="button" [disabled]="busy()" (click)="list.control(instance().id, 'restart')">
          {{ t().bot.restart }}
        </button>
      }
      <button
        type="button"
        class="text-bad"
        [disabled]="busy() || instance().status === 'starting'"
        (click)="confirmingDelete.set(true)"
      >
        {{ t().bot.delete }}
      </button>
    </app-action-menu>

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

  protected readonly busy = computed(() => this.list.isBusy(this.instance().id));
  /** It could not start again. */
  protected readonly removed = computed(() => botTypeInfo(this.instance().miner_type).removed);
  protected readonly name = computed(() => instanceName(this.instance()));
  /** Null for users, who only see their own bots. */
  protected readonly owner = computed(() => this.list.ownerName(this.instance()));
  protected readonly confirmingDelete = signal(false);
}
