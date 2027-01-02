import { Component, computed, inject, input } from '@angular/core';
import { Button } from '../../../shared/components/button';
import { Sprite } from '../../../shared/components/sprite';
import { burst } from '../../../shared/effects';
import { t } from '../../../shared/i18n/i18n';
import type { MineGoal } from '../../../shared/mine.service';
import { formatNumber, formatShort } from '../../../shared/numbers';
import { ToastService } from '../../../shared/toast.service';
import { MineGame } from '../mine-game';
import { GOAL_SPRITES, shareOfGoal } from '../mine-look';
import { MineMeter } from './mine-meter';

/** A goal with its bar. Once it is reached, its coins wait behind the button. */
@Component({
  selector: 'app-mine-goal',
  imports: [Button, MineMeter, Sprite],
  host: { class: 'flex items-center gap-3' },
  template: `
    @let goal = this.goal();
    <app-mine-meter
      class="min-w-0 flex-1"
      [sprite]="sprites[goal.goal]"
      [label]="t().mine.goals.texts[goal.goal](formatNumber(goal.needed ?? goal.reached))"
      [value]="
        goal.needed === null
          ? t().mine.complete
          : formatShort(goal.reached) + ' / ' + formatShort(goal.needed)
      "
      [share]="goal.needed === null ? 1 : share()"
    />
    <!-- Always as wide, so that nothing moves once it is reached. -->
    <div class="w-22 shrink-0">
      @if (goal.needed !== null && share() === 1) {
        <app-button
          class="block"
          [fullWidth]="true"
          [disabled]="game.isBusy() || game.isOffline()"
          (click)="claim($event)"
        >
          <span class="sr-only">{{ t().mine.goals.claim }}</span>
          <app-sprite class="size-5" name="coin" />+{{ formatNumber(goal.coins) }}
        </app-button>
      } @else if (goal.needed !== null) {
        <p
          class="flex h-11 items-center justify-center gap-1.5 text-xs text-muted tabular-nums"
          [title]="t().mine.coins('+' + formatNumber(goal.coins))"
        >
          <app-sprite class="size-5" name="coin" />+{{ formatNumber(goal.coins) }}
        </p>
      }
    </div>
  `,
})
export class MineGoalRow {
  protected readonly t = t;
  protected readonly sprites = GOAL_SPRITES;
  protected readonly formatNumber = formatNumber;
  protected readonly formatShort = formatShort;
  protected readonly game = inject(MineGame);
  private readonly toast = inject(ToastService);
  readonly goal = input.required<MineGoal>();
  protected readonly share = computed(() => shareOfGoal(this.goal()));

  protected claim({ currentTarget }: Event): void {
    const { goal } = this.goal();
    burst(currentTarget as Element);
    this.game.act((api) => api.claimGoal(goal)).catch(this.toast.showError);
  }
}
