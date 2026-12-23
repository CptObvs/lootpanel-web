import { Component, computed, input, output } from '@angular/core';
import { BarChart } from '../../../shared/components/bar-chart';
import { GameList } from '../../../shared/components/game-list';
import { GameFigures } from '../../../shared/components/game-figures';
import { t } from '../../../shared/i18n/i18n';
import type { FoundGame } from '../../../shared/miner-types';
import { countByMonth } from '../../../shared/periods';

/** The games that a bot has found. */
@Component({
  selector: 'app-games-results',
  imports: [BarChart, GameFigures, GameList],
  host: { class: 'block space-y-6' },
  template: `
    @if (games().length > 0) {
      <app-game-figures [games]="games()" />
      <app-bar-chart class="panel p-4" [title]="t().games.perMonth" [bars]="months()" />
    }
    <section>
      <h2 class="panel-title mb-3">{{ t().games.loot }}</h2>
      <app-game-list [games]="games()" [error]="error()" (changed)="changed.emit()" />
    </section>
  `,
})
export class GamesResults {
  protected readonly t = t;
  readonly games = input.required<FoundGame[]>();
  readonly error = input.required<string>();
  readonly changed = output();
  protected readonly months = computed(() =>
    countByMonth(
      this.games().flatMap(({ state, time }) => (state === 'claimed' && time ? time : [])),
      12,
    ),
  );
}
