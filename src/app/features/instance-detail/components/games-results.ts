import { Component, computed, input, output } from '@angular/core';
import { GameCharts } from '../../../shared/components/game-charts';
import { GameCover } from '../../../shared/components/game-cover';
import { GameList } from '../../../shared/components/game-list';
import { GiveawayList } from '../../../shared/components/giveaway-list';
import { StoreIcon } from '../../../shared/components/store-icon';
import { formatDate } from '../../../shared/dates';
import { filterGames, sortGames } from '../../../shared/game-selection';
import { t } from '../../../shared/i18n/i18n';
import type { FoundGame } from '../../../shared/miner-types';

const LATEST = 4;

/** What a bot has claimed: the latest games first, then the numbers, all games and what else is free. */
@Component({
  selector: 'app-games-results',
  imports: [GameCharts, GameCover, GameList, GiveawayList, StoreIcon],
  host: { class: 'block space-y-6' },
  template: `
    @if (latest().length > 0) {
      <section>
        <h2 class="panel-title mb-3">{{ t().games.latest }}</h2>
        <ul class="grid grid-cols-2 gap-4 sm:grid-cols-4">
          @for (game of latest(); track $index) {
            <li class="min-w-0">
              <app-game-cover class="w-full" [game]="game" />
              <p class="mt-2 truncate text-sm font-semibold" [title]="game.title">
                {{ game.title }}
              </p>
              <p class="flex items-center gap-1.5 text-xs text-muted">
                <app-store-icon class="size-3.5 shrink-0" [store]="game.store" />
                @if (game.time) {
                  {{ formatDate(game.time) }}
                }
              </p>
            </li>
          }
        </ul>
      </section>
    }
    @if (games().length > 0) {
      <app-game-charts [games]="games()" />
    }
    <app-game-list
      [games]="games()"
      [error]="error()"
      [canShare]="canShare()"
      (changed)="changed.emit()"
    />
    <app-giveaway-list />
  `,
})
export class GamesResults {
  protected readonly t = t;
  protected readonly formatDate = formatDate;
  readonly games = input.required<FoundGame[]>();
  readonly error = input.required<string>();
  readonly canShare = input.required<boolean>();
  readonly changed = output();
  protected readonly latest = computed(() =>
    sortGames(filterGames(this.games(), 'claimed'), 'newest').slice(0, LATEST),
  );
}
