import { Component, computed, input } from '@angular/core';
import { filterGames } from '../game-selection';
import { t } from '../i18n/i18n';
import type { FreeGame } from '../miner-types';
import { countBy, recentMonths } from '../periods';
import { storeName } from '../stores';
import { BarChart } from './bar-chart';
import { GameFigures } from './game-figures';
import { Ranking } from './ranking';

/** Found games in numbers: how many, when and where. */
@Component({
  selector: 'app-game-charts',
  imports: [BarChart, GameFigures, Ranking],
  host: { class: 'report block' },
  template: `
    <app-game-figures [games]="games()" />
    @if (claimed().length > 0) {
      <div class="chart-row">
        <app-bar-chart class="p-4" [title]="t().games.perMonth" [bars]="months()" />
        <app-ranking class="p-4" [title]="t().games.perStore" [rows]="stores()" />
      </div>
    }
  `,
})
export class GameCharts {
  protected readonly t = t;
  readonly games = input.required<FreeGame[]>();
  protected readonly claimed = computed(() => filterGames(this.games(), 'claimed'));
  protected readonly months = computed(() =>
    recentMonths(this.claimed().flatMap(({ time }) => time ?? [])),
  );
  protected readonly stores = computed(() =>
    countBy(this.claimed().map(({ store }) => store)).map(([store, value]) => ({
      label: storeName(store),
      value,
      store,
      open: filterGames(this.games(), 'open').filter((game) => game.store === store).length,
    })),
  );
}
