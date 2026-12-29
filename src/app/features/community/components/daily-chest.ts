import { Component, inject, output, signal } from '@angular/core';
import { Button } from '../../../shared/components/button';
import { Sprite } from '../../../shared/components/sprite';
import { t } from '../../../shared/i18n/i18n';
import { type Chest, InstancesService } from '../../../shared/instances.service';
import { lastingResource } from '../../../shared/lasting-resource';
import { trackLoading } from '../../../shared/loading';
import { pollWhileVisible } from '../../../shared/polling';
import { ToastService } from '../../../shared/toast.service';

/** The next day has a new chest. */
const REFRESH_MS = 300_000;

/** One chest a day with a bit of experience. */
@Component({
  selector: 'app-daily-chest',
  imports: [Button, Sprite],
  host: { class: 'flex items-center gap-3' },
  template: `
    @if (chest.value(); as today) {
      <app-sprite class="size-12 shrink-0" [name]="today.xp === null ? 'chest' : 'coin'" />
      <div class="min-w-0">
        @if (today.xp === null) {
          <app-button [loading]="opening()" (click)="open()">{{
            t().community.openChest
          }}</app-button>
        } @else {
          <p class="font-semibold tabular-nums" role="status">
            {{ t().community.chestXp(today.xp) }}
          </p>
        }
        <p class="mt-1 text-xs text-muted">
          {{ today.streak > 0 ? t().community.streak(today.streak) : t().community.chestHint }}
        </p>
      </div>
    }
  `,
})
export class DailyChest {
  protected readonly t = t;
  private readonly api = inject(InstancesService);
  private readonly toast = inject(ToastService);
  readonly opened = output<Chest>();
  protected readonly chest = lastingResource({ loader: () => this.api.chest() });
  protected readonly opening = signal(false);

  constructor() {
    pollWhileVisible(this.chest, REFRESH_MS);
  }

  protected open(): void {
    if (this.opening()) return;
    trackLoading(this.opening, this.api.openChest()).then((chest) => {
      this.chest.reload();
      this.opened.emit(chest);
    }, this.toast.showError);
  }
}
