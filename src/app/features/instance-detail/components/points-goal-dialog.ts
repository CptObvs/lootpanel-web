import { Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { Button } from '../../../shared/components/button';
import { Modal } from '../../../shared/components/modal';
import { t } from '../../../shared/i18n/i18n';
import { InstancesService } from '../../../shared/instances.service';
import { lastingResource } from '../../../shared/lasting-resource';
import { trackLoading } from '../../../shared/loading';
import type { StreamerPoints } from '../../../shared/miner-types';
import { formatNumber } from '../../../shared/numbers';

/** Pick a reward that a channel really has, or type how many points it should be. */
@Component({
  selector: 'app-points-goal-dialog',
  imports: [Button, Modal],
  template: `
    <dialog #dialog appModal aria-labelledby="goal-title" (close)="close.emit()">
      <form class="space-y-4" (submit)="$event.preventDefault(); save(dialog)">
        <h2 id="goal-title" class="panel-title">{{ t().goals.dialogTitle }}</h2>
        <label class="block">
          <span class="mb-1 block text-xs font-medium">{{ t().goals.streamer }}</span>
          <select #select class="field" (change)="chosenStreamer.set(select.value)">
            @for (option of streamers(); track option.name) {
              <option [value]="option.name" [selected]="option.name === streamer()">
                {{ option.name }}
              </option>
            }
          </select>
        </label>
        <!-- As high as a few rewards, so that the dialog does not jump when they arrive. -->
        <div
          class="h-52 overflow-y-auto rounded-lg border border-line"
          role="radiogroup"
          [attr.aria-label]="t().goals.reward"
        >
          @if (offers(); as list) {
            @for (reward of list; track $index) {
              <label
                class="flex min-h-10 cursor-pointer items-center justify-between gap-3 border-b border-line px-3 py-2 last:border-b-0 hover:bg-raised has-checked:bg-raised has-checked:font-semibold has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-brand"
              >
                <input
                  type="radio"
                  name="reward"
                  class="sr-only"
                  [checked]="chosen() === reward"
                  (change)="choose(reward)"
                />
                <span class="min-w-0 break-words">{{ reward.title }}</span>
                <span class="shrink-0 text-muted tabular-nums">{{
                  formatNumber(reward.cost)
                }}</span>
              </label>
            } @empty {
              <p class="p-3 text-muted">{{ t().goals.noRewards }}</p>
            }
          } @else {
            <p class="p-3 text-muted" [attr.role]="rewards.error() ? 'alert' : 'status'">
              {{ rewards.error() || t().goals.loading }}
            </p>
          }
        </div>
        <label class="flex items-center justify-between gap-4">
          <span>{{ t().goals.orAmount }}</span>
          <input
            #amount
            type="number"
            inputmode="numeric"
            min="1"
            max="1000000000"
            step="1"
            class="field w-36 text-right"
            [value]="typed()"
            (input)="type(amount.value)"
          />
        </label>
        @if (error()) {
          <p class="text-bad" role="alert">{{ error() }}</p>
        }
        <div class="flex justify-end gap-2">
          <app-button variant="secondary" (click)="dialog.close()">{{
            t().common.cancel
          }}</app-button>
          <app-button type="submit" [disabled]="!goal()" [loading]="busy()">{{
            t().goals.save
          }}</app-button>
        </div>
      </form>
    </dialog>
  `,
})
export class PointsGoalDialog {
  protected readonly t = t;
  protected readonly formatNumber = formatNumber;
  private readonly instances = inject(InstancesService);
  readonly botId = input.required<string>();
  readonly streamers = input.required<StreamerPoints[]>();
  readonly saved = output();
  readonly close = output();

  protected readonly chosenStreamer = signal('');
  /** The first without a goal, until the user picks one. */
  protected readonly streamer = computed(
    () =>
      this.chosenStreamer() ||
      (this.streamers().find(({ goal }) => !goal) ?? this.streamers()[0]).name,
  );
  protected readonly rewards = lastingResource({
    params: computed(() => ({ bot: this.botId(), streamer: this.streamer() })),
    loader: async ({ params }) => ({
      streamer: params.streamer,
      list: await this.instances.rewards(params.bot, params.streamer),
    }),
  });
  /** Not those of the streamer before, which stay until the new ones are there. */
  protected readonly offers = computed(() => {
    const known = this.rewards.value();
    return known?.streamer === this.streamer() ? known.list : undefined;
  });
  protected readonly chosen = linkedSignal<string, { title: string; cost: number } | null>({
    source: this.streamer,
    computation: () => null,
  });
  protected readonly typed = signal('');
  protected readonly goal = computed(() => {
    const reward = this.chosen();
    if (reward) return { title: reward.title, cost: reward.cost };
    const cost = Math.floor(Number(this.typed()));
    return cost > 0 ? { cost } : null;
  });
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected choose(reward: { title: string; cost: number }): void {
    this.chosen.set(reward);
    this.typed.set('');
  }

  protected type(value: string): void {
    this.typed.set(value);
    this.chosen.set(null);
  }

  protected save(dialog: HTMLDialogElement): void {
    const goal = this.goal();
    if (!goal || this.busy()) return;
    trackLoading(this.busy, this.instances.setGoal(this.botId(), this.streamer(), goal)).then(
      () => {
        this.saved.emit();
        dialog.close();
      },
      (error: Error) => this.error.set(error.message),
    );
  }
}
