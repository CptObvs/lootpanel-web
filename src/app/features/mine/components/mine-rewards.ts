import { Component, computed, inject, input } from '@angular/core';
import { AuthService } from '../../../core/auth/auth.service';
import { Icon } from '../../../shared/components/icon';
import { Sprite } from '../../../shared/components/sprite';
import { t } from '../../../shared/i18n/i18n';
import type { Mine } from '../../../shared/mine.service';
import { REWARD_SPRITES } from '../mine-look';

/** What the deepest mine has unlocked outside of the game. */
@Component({
  selector: 'app-mine-rewards',
  imports: [Icon, Sprite],
  host: { class: 'block p-4' },
  template: `
    <p class="text-xs text-muted">{{ t().mine.rewardsHint }}</p>
    <ol class="mt-3 grid gap-x-6 sm:grid-cols-2">
      @for (item of rewards(); track item.reward) {
        <li class="flex items-center gap-3 border-b border-line py-2.5">
          <span class="grid size-10 shrink-0 place-items-center rounded-md bg-canvas shadow-groove">
            @if (sprites[item.reward]; as sprite) {
              <app-sprite class="size-7" [class.mine-unknown]="!item.isReached" [name]="sprite" />
            } @else {
              <b [class]="'text-lg name-' + item.reward" aria-hidden="true">{{ initial() }}</b>
            }
          </span>
          <div class="min-w-0 flex-1">
            <p class="text-sm font-semibold">{{ t().mine.rewardNames[item.reward] }}</p>
            <p class="text-xs text-muted">{{ t().mine.rewardFrom(item.chest) }}</p>
          </div>
          @if (item.isReached) {
            <app-icon name="check" class="size-5 text-good" />
            <span class="sr-only">{{ t().mine.reached }}</span>
          }
        </li>
      }
    </ol>
  `,
})
export class MineRewards {
  protected readonly t = t;
  protected readonly sprites = REWARD_SPRITES;
  private readonly auth = inject(AuthService);
  readonly mine = input.required<Mine>();
  protected readonly initial = computed(() => this.auth.currentUser()?.username[0].toUpperCase());
  protected readonly rewards = computed(() =>
    this.mine().rewards.map((item) => ({ ...item, isReached: item.chest <= this.mine().record })),
  );
}
