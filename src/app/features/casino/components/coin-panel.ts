import { Component, computed, input } from '@angular/core';
import type { Casino } from '../../../shared/casino.service';
import { Sprite } from '../../../shared/components/sprite';
import { t } from '../../../shared/i18n/i18n';
import { formatChange, formatNumber } from '../../../shared/numbers';

/** The balance and what has changed it. */
@Component({
  selector: 'app-coin-panel',
  imports: [Sprite],
  host: { class: 'panel block' },
  template: `
    <div class="flex items-center gap-3 p-4">
      <app-sprite class="size-12 shrink-0" name="coin" />
      <div>
        <h2 class="text-xs text-muted">{{ t().casino.yourCoins }}</h2>
        <p class="font-pixel text-3xl leading-none tabular-nums" role="status">
          {{ formatNumber(casino().coins) }}
        </p>
      </div>
    </div>
    @if (sources().length > 0) {
      <div class="border-t border-line p-4">
        <h3 class="text-xs text-muted">{{ t().casino.lastDays }}</h3>
        <dl class="mt-2 space-y-1.5 text-sm">
          @for (item of sources(); track item.source) {
            <div class="flex justify-between gap-3">
              <dt>{{ t().casino.sources[item.source] }}</dt>
              <dd class="tabular-nums" [class.text-good]="item.amount > 0">
                {{ formatChange(item.amount) }}
              </dd>
            </div>
          }
        </dl>
      </div>
    }
    <details class="group border-t border-line text-sm">
      <summary class="cursor-pointer p-4 font-medium">{{ t().casino.howTo }}</summary>
      <ul class="space-y-1.5 px-4 pb-4 text-muted">
        @for (way of t().casino.ways; track way) {
          <li>{{ way }}</li>
        }
      </ul>
    </details>
    @if (casino().wins.length > 0) {
      <div class="border-t border-line p-4">
        <h3 class="text-xs text-muted">{{ t().casino.bigWins }}</h3>
        <ol class="mt-2 space-y-1.5 text-sm">
          @for (win of casino().wins; track $index) {
            <li class="flex items-center gap-2">
              <span class="min-w-0 truncate font-medium">{{ win.username }}</span>
              @if (win.flair) {
                <app-sprite class="size-4 shrink-0" [name]="win.flair" />
              }
              <span class="ml-auto shrink-0 text-xs text-muted">{{
                t().casino.games[win.game]
              }}</span>
              <span class="shrink-0 tabular-nums">{{ formatChange(win.amount) }}</span>
            </li>
          }
        </ol>
      </div>
    }
  `,
})
export class CoinPanel {
  protected readonly t = t;
  protected readonly formatNumber = formatNumber;
  protected readonly formatChange = formatChange;
  readonly casino = input.required<Casino>();
  /** The biggest change first. */
  protected readonly sources = computed(() => {
    const amounts = new Map<Casino['changes'][number]['source'], number>();
    for (const { source, amount } of this.casino().changes) {
      amounts.set(source, (amounts.get(source) ?? 0) + amount);
    }
    return [...amounts]
      .map(([source, amount]) => ({ source, amount }))
      .filter(({ amount }) => amount !== 0)
      .sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount));
  });
}
