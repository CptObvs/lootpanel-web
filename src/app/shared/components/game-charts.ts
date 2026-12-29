import { Component, computed, input } from '@angular/core';
import { sinceFirstValue } from '../bars';
import { filterGames } from '../game-selection';
import { t } from '../i18n/i18n';
import type { FreeGame } from '../miner-types';
import { countBy, countByMonth } from '../periods';
import { storeName } from '../stores';
import { BarChart } from './bar-chart';
import { GameFigures } from './game-figures';
import { Ranking } from './ranking';

const MONTHS = 12;

/** Found games in numbers: how many, when and where. */
@Component({
  selector: 'app-game-charts',
  imports: [BarChart, GameFigures, Ranking],
  host: { class: 'block space-y-6' },
  template: `
    <app-game-figures [games]="games()" />
    @if (claimed().length > 0) {
      <div class="chart-row">
        <app-bar-chart class="panel p-4" [title]="t().games.perMonth" [bars]="months()" />
        <app-ranking class="panel p-4" [title]="t().games.perStore" [rows]="stores()" />
      </div>
    }
  `,
})
export class GameCharts {
  protected readonly t = t;
  readonly games = input.required<FreeGame[]>();
  protected readonly claimed = computed(() => filterGames(this.games(), 'claimed'));
  protected readonly months = computed(() =>
    sinceFirstValue(
      countByMonth(
        this.claimed().flatMap(({ time }) => time ?? []),
        MONTHS,
      ),
    ),
  );
  protected readonly stores = computed(() =>
    countBy(this.claimed().map(({ store }) => store)).map(([store, value]) => ({
      label: storeName(store),
      value,
      store,
    })),
  );
}
