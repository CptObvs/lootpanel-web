import { Component, inject, input } from '@angular/core';
import { Button } from '../../../shared/components/button';
import { Sprite } from '../../../shared/components/sprite';
import { UserName } from '../../../shared/components/user-name';
import { burst } from '../../../shared/effects';
import { t } from '../../../shared/i18n/i18n';
import type { Mine } from '../../../shared/mine.service';
import { formatNumber } from '../../../shared/numbers';
import { ToastService } from '../../../shared/toast.service';
import { MineGame } from '../mine-game';

const AMOUNTS = [10, 50, 100];

/** The shaft that all users dig together. Every chest counts by itself, coins make it faster. */
@Component({
  selector: 'app-mine-shared',
  imports: [Button, Sprite, UserName],
  host: { class: 'block' },
  template: `
    @let shaft = mine().shared;
    <div class="space-y-4 p-4">
      <div class="flex items-center gap-4">
        <app-sprite class="size-12 shrink-0" name="drill" />
        <div class="min-w-0 flex-1">
          <p class="flex items-baseline justify-between gap-3">
            <span class="font-semibold">{{ t().mine.shared.layer(shaft.layer) }}</span>
            <span class="text-xs text-muted tabular-nums">{{
              t().mine.shared.metres(formatNumber(shaft.metres), formatNumber(shaft.goal))
            }}</span>
          </p>
          <div class="progress mt-2 h-2.5" aria-hidden="true">
            <div [style.width.%]="(shaft.metres / shaft.goal) * 100"></div>
          </div>
        </div>
      </div>
      <p class="text-sm text-muted">{{ t().mine.shared.text(shaft.coins) }}</p>
      <div class="min-h-6 text-sm" role="status">
        @if (shaft.others > 0) {
          <p class="flex items-center gap-2 font-semibold">
            <i class="size-2 shrink-0 rounded-full bg-good" aria-hidden="true"></i>
            {{ t().mine.shared.together(shaft.others, shaft.together) }}
          </p>
        } @else {
          <p class="text-muted">{{ t().mine.shared.alone(shaft.together) }}</p>
        }
      </div>
      @if (game.news().length > 0) {
        <ul class="space-y-1 text-sm" aria-hidden="true">
          @for (item of game.news(); track item) {
            <li class="dug flex items-baseline gap-2">
              <span class="min-w-0 truncate">{{ item.username ?? t().mine.shared.somebody }}</span>
              <span class="shrink-0 font-semibold text-brand tabular-nums"
                >+{{ formatNumber(item.dug) }} m</span
              >
            </li>
          }
        </ul>
      }
      <div
        class="flex flex-wrap items-center gap-2"
        role="group"
        [attr.aria-label]="t().mine.shared.speedUp"
      >
        <span class="mr-1 text-sm font-medium">{{ t().mine.shared.speedUp }}</span>
        @for (amount of amounts; track amount) {
          <app-button
            variant="secondary"
            [disabled]="amount > mine().coins || game.isBusy()"
            (click)="pay(amount, $event)"
            ><app-sprite class="size-4" name="coin" />{{ amount }}</app-button
          >
        }
      </div>
    </div>
    <div class="grid gap-x-8 gap-y-5 border-t border-line p-4 sm:grid-cols-2 empty:hidden">
      @if (shaft.helpers.length > 0) {
        <section>
          <h3 class="text-sm font-semibold">{{ t().mine.shared.helpers }}</h3>
          <ol class="mt-2 space-y-1.5 text-sm">
            @for (helper of shaft.helpers; track helper.username) {
              <li class="flex items-center gap-2">
                <app-user-name [user]="helper" />
                <span class="ml-auto shrink-0 text-muted tabular-nums"
                  >{{ formatNumber(helper.metres) }} m</span
                >
              </li>
            }
          </ol>
        </section>
      }
      @if (mine().best.length > 1) {
        <section>
          <h3 class="text-sm font-semibold">{{ t().mine.best }}</h3>
          <ol class="mt-2 space-y-1.5 text-sm">
            @for (score of mine().best; track score.username) {
              <li class="flex items-center gap-2">
                <app-user-name [user]="score" />
                <span class="ml-auto shrink-0 text-muted tabular-nums">{{
                  t().mine.depth(score.depth)
                }}</span>
              </li>
            }
          </ol>
        </section>
      }
    </div>
  `,
})
export class MineShared {
  protected readonly t = t;
  protected readonly formatNumber = formatNumber;
  protected readonly amounts = AMOUNTS;
  protected readonly game = inject(MineGame);
  private readonly toast = inject(ToastService);
  readonly mine = input.required<Mine>();

  protected pay(amount: number, { currentTarget }: Event): void {
    this.game
      .act((api) => api.digShared(amount))
      .then(() => burst(currentTarget as Element), this.toast.showError);
  }
}
