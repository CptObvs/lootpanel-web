import { Component, computed, input } from '@angular/core';
import { t } from '../i18n/i18n';
import type { Instance } from '../miner-types';
import { countSince, recentMonths } from '../periods';
import { injectDrops } from '../results';
import { BarChart, hasSeveral } from './bar-chart';
import { CardFigure, type FigureSize } from './card-figure';

const LATEST = 2;

/** What a drops miner has claimed, for its card. */
@Component({
  selector: 'app-drops-summary',
  imports: [BarChart, CardFigure],
  host: { class: 'block space-y-3 empty:hidden' },
  template: `
    @if (drops.value(); as all) {
      @if (all.length > 0) {
        <app-card-figure
          sprite="parachute"
          [size]="size()"
          [value]="all.length"
          [label]="t().drops.title"
        >
          @if (thisWeek(); as count) {
            {{ t().results.thisWeek(count) }}
          }
        </app-card-figure>
        @if (size() === 'card') {
          <ul class="space-y-1 text-sm">
            @for (drop of latest(); track $index) {
              <li class="flex gap-2">
                <span class="truncate">{{ drop.reward }}</span>
                <span class="ml-auto max-w-1/2 shrink-0 truncate text-muted">{{ drop.game }}</span>
              </li>
            }
          </ul>
          @if (hasSeveral(months())) {
            <app-bar-chart small [title]="t().drops.perMonth" [bars]="months()" />
          }
        }
      } @else if (size() !== 'screen' && !alongside()) {
        <p class="text-sm text-muted">{{ t().drops.empty }}</p>
      }
    }
  `,
})
export class DropsSummary {
  protected readonly t = t;
  protected readonly hasSeveral = hasSeveral;
  readonly instance = input.required<Instance>();
  /** Only a card has room for more than the number. */
  readonly size = input<FigureSize>('card');
  /** For a bot that collects something else first. Shows nothing without drops. */
  readonly alongside = input<boolean | undefined>(false);
  protected readonly drops = injectDrops(computed(() => this.instance().id));
  protected readonly latest = computed(() => this.drops.value()?.slice(0, LATEST) ?? []);
  private readonly times = computed(
    () => this.drops.value()?.map(({ claimed_at }) => claimed_at) ?? [],
  );
  protected readonly months = computed(() => recentMonths(this.times()));
  protected readonly thisWeek = computed(() => countSince(this.times(), 7));
}
