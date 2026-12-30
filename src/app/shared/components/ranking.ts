import { Component, computed, input } from '@angular/core';
import { t } from '../i18n/i18n';
import type { GameStore } from '../miner-types';
import { formatNumber, sum } from '../numbers';
import { StoreIcon } from './store-icon';

export interface RankingRow {
  label: string;
  value: number;
  store?: GameStore;
}

const MAX_ROWS = 6;

/** Compares amounts with a bar for each. The smallest are added up when there are too many. */
@Component({
  selector: 'app-ranking',
  imports: [StoreIcon],
  host: { class: 'block' },
  template: `
    <h2 class="panel-title">{{ title() }}</h2>
    @if (hint()) {
      <p class="text-xs text-muted">{{ hint() }}</p>
    }
    <dl class="mt-3 space-y-2.5 text-sm">
      @for (row of shown(); track row.label) {
        <div class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1">
          <dt class="flex min-w-0 items-center gap-2">
            @if (row.store; as store) {
              <app-store-icon class="size-3.5" [store]="store" />
            }
            <span class="truncate" [title]="row.label">{{ row.label }}</span>
          </dt>
          <dd class="font-medium tabular-nums">{{ format()(row.value) }}</dd>
          <div class="col-span-2 h-1.5" aria-hidden="true">
            <div
              class="h-full bg-muted/70 forced-colors:bg-[CanvasText]"
              [style.width.%]="row.share"
            ></div>
          </div>
        </div>
      }
    </dl>
  `,
})
export class Ranking {
  readonly title = input.required<string>();
  readonly hint = input('');
  readonly rows = input.required<RankingRow[]>();
  readonly format = input<(value: number) => string>(formatNumber);

  protected readonly shown = computed(() => {
    const sorted = [...this.rows()].sort((a, b) => b.value - a.value);
    const rows = sorted.length > MAX_ROWS ? sorted.slice(0, MAX_ROWS - 1) : sorted;
    const rest = sorted.slice(rows.length).map(({ value }) => value);
    if (rest.length > 0) rows.push({ label: t().results.others(rest.length), value: sum(rest) });
    const max = Math.max(1, ...rows.map(({ value }) => value));
    return rows.map((row) => ({ ...row, share: (Math.max(0, row.value) / max) * 100 }));
  });
}
