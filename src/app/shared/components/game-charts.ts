import { Component, computed, input } from '@angular/core';
import { filterGames } from '../game-selection';
import { t } from '../i18n/i18n';
import type { FreeGame } from '../miner-types';
import { countBy, recentMonths } from '../periods';
import { storeName } from '../stores';
import { BarChart } from './bar-chart';
import { Ranking } from './ranking';

/** When and where a bot has claimed games. */
@Component({
  selector: 'app-game-charts',
  imports: [BarChart, Ranking],
  host: { class: 'chart-row' },
  template: `
    <app-bar-chart class="p-4" [title]="t().games.perMonth" [bars]="months()" />
    <app-ranking class="p-4" [title]="t().games.perStore" [rows]="stores()" />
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
