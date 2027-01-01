import { Component, computed, input } from '@angular/core';
import { t } from '../i18n/i18n';
import type { GameStore } from '../miner-types';
import { formatNumber, sum } from '../numbers';
import type { SpriteName } from '../sprites';
import { Sprite } from './sprite';
import { StoreIcon } from './store-icon';

export interface RankingRow {
  label: string;
  value: number;
  store?: GameStore;
  sprite?: SpriteName;
  /** What could have been more, as an outline behind the bar. */
  open?: number;
}

const MAX_ROWS = 6;

/** Compares amounts with a bar for each. The smallest are added up when there are too many. */
@Component({
  selector: 'app-ranking',
  imports: [Sprite, StoreIcon],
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
            } @else if (row.sprite) {
              <app-sprite class="size-5 shrink-0" [name]="row.sprite" />
            }
            <span class="truncate" [title]="row.label">{{ row.label }}</span>
          </dt>
          <dd class="font-medium tabular-nums">
            {{ format()(row.value) }}
            @if (row.open) {
              <span class="font-normal text-muted">{{ t().games.notClaimed(row.open) }}</span>
            }
          </dd>
          <div class="col-span-2 flex h-1.5" aria-hidden="true">
            <div
              class="h-full bg-brand forced-colors:bg-[CanvasText]"
              [style.width.%]="row.share"
            ></div>
            <div
              class="h-full border border-brand border-l-0"
              [class.hidden]="!row.open"
              [style.width.%]="row.openShare"
            ></div>
          </div>
        </div>
      }
    </dl>
  `,
})
export class Ranking {
  protected readonly t = t;
  readonly title = input.required<string>();
  readonly hint = input('');
  readonly rows = input.required<RankingRow[]>();
  readonly format = input<(value: number) => string>(formatNumber);

  protected readonly shown = computed(() => {
    const sorted = [...this.rows()].sort((a, b) => b.value - a.value);
    const rows = sorted.length > MAX_ROWS ? sorted.slice(0, MAX_ROWS - 1) : sorted;
    const rest = sorted.slice(rows.length).map(({ value }) => value);
    if (rest.length > 0) rows.push({ label: t().results.others(rest.length), value: sum(rest) });
    const max = Math.max(1, ...rows.map(({ value, open }) => value + (open ?? 0)));
    return rows.map((row) => ({
      ...row,
      share: (Math.max(0, row.value) / max) * 100,
      openShare: ((row.open ?? 0) / max) * 100,
    }));
  });
}
