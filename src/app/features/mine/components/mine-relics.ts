import { Component, computed, inject, input } from '@angular/core';
import { Button } from '../../../shared/components/button';
import { Sprite } from '../../../shared/components/sprite';
import { t } from '../../../shared/i18n/i18n';
import type { Mine } from '../../../shared/mine.service';
import { formatNumber } from '../../../shared/numbers';
import { ToastService } from '../../../shared/toast.service';
import { MineGame } from '../mine-game';
import { RELIC_AMOUNTS } from '../mine-look';

/** What was in the chests of the bosses. It stays in every mine. */
@Component({
  selector: 'app-mine-relics',
  imports: [Button, Sprite],
  host: { class: 'block' },
  template: `
    <div class="flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
      <app-sprite class="size-10 shrink-0" name="chest" />
      <div class="min-w-48 flex-1">
        <p class="font-semibold">{{ t().mine.relics.chests(mine().chests) }}</p>
        <p class="text-xs text-muted">{{ t().mine.relics.text }}</p>
      </div>
      <app-button
        [disabled]="mine().chests === 0 || game.isBusy() || game.isOffline()"
        (click)="open()"
        >{{ t().mine.relics.open(mine().chests) }}</app-button
      >
    </div>
    <ul class="grid grid-cols-2 gap-2 px-4 pb-4 sm:grid-cols-3">
      @for (item of relics(); track item.relic) {
        <li class="flex items-center gap-3 rounded-md bg-canvas p-2.5 shadow-groove">
          <span class="relative shrink-0">
            <app-sprite
              class="size-11"
              [class.mine-unknown]="item.level === 0"
              [name]="item.relic"
            />
            @if (item.level > 0) {
              <span class="mine-count"
                ><span class="sr-only">{{ t().mine.relics.level }}</span
                >{{ item.level }}</span
              >
            }
          </span>
          <p class="min-w-0 text-xs leading-4 text-muted">
            <span class="block text-sm font-semibold text-ink">{{ item.text.name }}</span>
            {{ item.text.value(formatNumber(item.amount)) }}
          </p>
        </li>
      }
    </ul>
  `,
})
export class MineRelics {
  protected readonly t = t;
  protected readonly formatNumber = formatNumber;
  protected readonly game = inject(MineGame);
  private readonly toast = inject(ToastService);
  readonly mine = input.required<Mine>();

  /** Without a level, what the first one would bring. */
  protected readonly relics = computed(() =>
    this.mine().relics.map(({ relic, level }) => ({
      relic,
      level,
      text: t().mine.relics.kinds[relic],
      amount: RELIC_AMOUNTS[relic] * Math.max(1, level),
    })),
  );

  protected open(): void {
    this.game.act((api) => api.openChests(true)).catch(this.toast.showError);
  }
}
