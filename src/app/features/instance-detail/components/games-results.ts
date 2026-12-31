import { Component, computed, input, output } from '@angular/core';
import { FoldedPanel } from '../../../shared/components/folded-panel';
import { GameCharts } from '../../../shared/components/game-charts';
import { GameList } from '../../../shared/components/game-list';
import { GiveawayList } from '../../../shared/components/giveaway-list';
import { filterGames } from '../../../shared/game-selection';
import { t } from '../../../shared/i18n/i18n';
import type { FoundGame } from '../../../shared/miner-types';

/** What a bot has claimed. What else is free and the statistics are folded. */
@Component({
  selector: 'app-games-results',
  imports: [FoldedPanel, GameCharts, GameList, GiveawayList],
  host: { class: 'block space-y-6' },
  template: `
    <!-- The header already says that there are none. -->
    @if (games().length > 0 || error()) {
      <app-game-list
        [games]="games()"
        [error]="error()"
        [canShare]="canShare()"
        (changed)="changed.emit()"
      />
    }
    <div class="panel divide-y divide-line not-has-[details]:hidden">
      <app-giveaway-list [games]="games()" />
      @if (hasClaimed()) {
        <app-folded-panel [title]="t().games.statistics">
          <app-game-charts class="border-t border-line" [games]="games()" />
        </app-folded-panel>
      }
    </div>
  `,
})
export class GamesResults {
  protected readonly t = t;
  readonly games = input.required<FoundGame[]>();
  readonly error = input.required<string>();
  readonly canShare = input.required<boolean>();
  readonly changed = output();
  protected readonly hasClaimed = computed(() => filterGames(this.games(), 'claimed').length > 0);
}
