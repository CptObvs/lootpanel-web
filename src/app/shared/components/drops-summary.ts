import { Component, computed, input } from '@angular/core';
import { t } from '../i18n/i18n';
import type { Instance } from '../miner-types';
import { countByMonth, countSince } from '../periods';
import { injectDrops } from '../results';
import { BarChart } from './bar-chart';

const LATEST = 2;

/** What a drops miner has claimed, for its card. */
@Component({
  selector: 'app-drops-summary',
  imports: [BarChart],
  template: `
    @if (drops.value(); as all) {
      @if (all.length > 0) {
        <p class="flex flex-wrap items-baseline gap-x-2 tabular-nums">
          <span class="text-2xl font-semibold">{{ all.length }}</span>
          <span class="text-sm text-muted">{{ t().drops.title }}</span>
          @if (thisWeek(); as count) {
            <span class="ml-auto text-sm font-medium text-good">{{
              t().results.thisWeek(count)
            }}</span>
          }
        </p>
        <ul class="mt-2 space-y-1 text-sm">
          @for (drop of latest(); track $index) {
            <li class="flex gap-2">
              <span class="truncate">{{ drop.reward }}</span>
              <span class="ml-auto shrink-0 text-muted">{{ drop.game }}</span>
            </li>
          }
        </ul>
        <app-bar-chart class="mt-4" small [title]="t().drops.perMonth" [bars]="months()" />
      } @else {
        <p class="text-sm text-muted">{{ t().drops.empty }}</p>
      }
    }
  `,
})
export class DropsSummary {
  protected readonly t = t;
  readonly instance = input.required<Instance>();
  protected readonly drops = injectDrops(computed(() => this.instance().id));
  protected readonly latest = computed(() => this.drops.value()?.slice(0, LATEST) ?? []);
  private readonly times = computed(
    () => this.drops.value()?.map(({ claimed_at }) => claimed_at) ?? [],
  );
  protected readonly months = computed(() => countByMonth(this.times(), 12));
  protected readonly thisWeek = computed(() => countSince(this.times(), 7));
}
