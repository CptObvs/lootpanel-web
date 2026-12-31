import { Component, computed, inject, input, output, signal } from '@angular/core';
import { Button } from '../../../shared/components/button';
import { Icon } from '../../../shared/components/icon';
import { t } from '../../../shared/i18n/i18n';
import { InstancesService } from '../../../shared/instances.service';
import type { StreamerPoints } from '../../../shared/miner-types';
import { formatNumber } from '../../../shared/numbers';
import { ToastService } from '../../../shared/toast.service';
import { PointsGoalDialog } from './points-goal-dialog';

/** What the user saves channel points for, and how long that still takes. */
@Component({
  selector: 'app-points-goals',
  imports: [Button, Icon, PointsGoalDialog],
  host: { class: 'panel block' },
  template: `
    <div class="flex items-center justify-between gap-4 p-4">
      <div class="min-w-0">
        <h2 class="panel-title">{{ t().goals.title }}</h2>
        <p class="text-xs text-muted">
          {{ saving().length === 0 ? t().goals.hint : t().goals.movesOn }}
        </p>
      </div>
      <app-button variant="secondary" (click)="isOpen.set(true)">{{ t().goals.new }}</app-button>
    </div>
    @if (saving().length > 0) {
      <ul class="divide-y divide-line border-t border-line text-sm">
        @for (item of saving(); track item.name) {
          <li class="flex items-center gap-2 py-3 pr-2 pl-4">
            <div class="min-w-0 flex-1">
              <p class="flex flex-wrap items-baseline justify-between gap-x-4">
                <span class="min-w-0 truncate"
                  ><span class="font-medium">{{ item.goal.title ?? t().goals.points }}</span>
                  <span class="ml-2 text-muted">{{ item.name }}</span></span
                >
                <span class="text-xs text-muted tabular-nums">
                  {{ formatNumber(item.points) }} / {{ formatNumber(item.goal.cost) }}
                  @if (item.points >= item.goal.cost) {
                    <span class="ml-2 font-semibold text-good">{{ t().goals.enough }}</span>
                  } @else if (item.goal.days_left; as days) {
                    <span class="ml-2 text-ink">{{ t().goals.daysLeft(days) }}</span>
                  }
                </span>
              </p>
              <div class="progress mt-2" aria-hidden="true">
                <div [style.width.%]="(item.points / item.goal.cost) * 100"></div>
              </div>
            </div>
            <app-button
              variant="ghost"
              [label]="t().goals.remove(item.name)"
              (click)="remove(item.name)"
              ><app-icon name="close"
            /></app-button>
          </li>
        }
      </ul>
    }
    @if (isOpen()) {
      <app-points-goal-dialog
        [botId]="botId()"
        [streamers]="streamers()"
        (saved)="changed.emit()"
        (close)="isOpen.set(false)"
      />
    }
  `,
})
export class PointsGoals {
  protected readonly t = t;
  protected readonly formatNumber = formatNumber;
  private readonly instances = inject(InstancesService);
  private readonly toast = inject(ToastService);
  readonly botId = input.required<string>();
  readonly streamers = input.required<StreamerPoints[]>();
  readonly changed = output();
  protected readonly isOpen = signal(false);
  protected readonly saving = computed(() =>
    this.streamers().flatMap(({ name, points, goal }) =>
      goal ? { name, goal, points: points ?? 0 } : [],
    ),
  );

  protected remove(streamer: string): void {
    this.instances
      .removeGoal(this.botId(), streamer)
      .then(() => this.changed.emit(), this.toast.showError);
  }
}
