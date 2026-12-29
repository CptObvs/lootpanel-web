import { booleanAttribute, Component, computed, input } from '@angular/core';
import { sinceFirstValue } from '../bars';
import { filterGames, sortGames } from '../game-selection';
import { t } from '../i18n/i18n';
import type { Instance } from '../miner-types';
import { countByMonth, countSince } from '../periods';
import { injectFreeGames } from '../results';
import { storeName } from '../stores';
import { BarChart, hasSeveral } from './bar-chart';
import { CardFigure } from './card-figure';
import { StoreIcon } from './store-icon';

const LATEST = 2;

/** What a games claimer has claimed, for its card. */
@Component({
  selector: 'app-games-summary',
  imports: [BarChart, CardFigure, StoreIcon],
  host: { class: 'block space-y-3' },
  template: `
    @if (claimed().length > 0) {
      <app-card-figure [compact]="compact()" [value]="claimed().length" [label]="t().games.title">
        @if (thisWeek(); as count) {
          {{ t().results.thisWeek(count) }}
        }
      </app-card-figure>
      @if (!compact()) {
        <ul class="space-y-1 text-sm">
          @for (game of latest(); track $index) {
            <li class="truncate">{{ game.title }}</li>
          }
        </ul>
        @if (hasSeveral(months())) {
          <app-bar-chart small [title]="t().games.perMonth" [bars]="months()" />
        }
      }
    } @else if (loot.loaded()) {
      <p class="text-sm text-muted">{{ loot.error() || t().games.empty }}</p>
    }
    @if (!compact()) {
      <ul class="flex flex-wrap gap-3 text-muted" [attr.aria-label]="t().games.stores">
        @for (store of instance().stores; track store) {
          <li class="relative" [title]="storeName(store)">
            <app-store-icon class="size-5" [store]="store" />
            <span class="sr-only">{{ storeName(store) }}</span>
          </li>
        }
      </ul>
    }
  `,
})
export class GamesSummary {
  protected readonly t = t;
  protected readonly storeName = storeName;
  protected readonly hasSeveral = hasSeveral;
  readonly instance = input.required<Instance>();
  /** Only the most important number. */
  readonly compact = input(false, { transform: booleanAttribute });

  protected readonly loot = injectFreeGames(computed(() => [this.instance().id]));
  protected readonly claimed = computed(() => filterGames(this.loot.games(), 'claimed'));
  protected readonly latest = computed(() => sortGames(this.claimed(), 'newest').slice(0, LATEST));
  private readonly times = computed(() => this.claimed().flatMap(({ time }) => time ?? []));
  protected readonly months = computed(() => sinceFirstValue(countByMonth(this.times(), 12)));
  protected readonly thisWeek = computed(() => countSince(this.times(), 7));
}
