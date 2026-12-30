import { Component, computed, input } from '@angular/core';
import type { Casino } from '../../../shared/casino.service';
import { UserName } from '../../../shared/components/user-name';
import { t } from '../../../shared/i18n/i18n';
import { formatChange } from '../../../shared/numbers';

/** What has changed the balance, and the biggest wins of all. */
@Component({
  selector: 'app-coin-panel',
  imports: [UserName],
  host: { class: 'panel block' },
  template: `
    @if (sources().length > 0) {
      <div class="border-b border-line p-4">
        <h2 class="panel-title">{{ t().casino.lastDays }}</h2>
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
    <details class="group text-sm">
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
              <app-user-name class="font-medium" [user]="win" />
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
