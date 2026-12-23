import { Component, input, output } from '@angular/core';
import { GameList } from '../../../shared/components/game-list';
import { GameCharts } from '../../../shared/components/game-charts';
import type { FoundGame } from '../../../shared/miner-types';

/** The games that a bot has found. */
@Component({
  selector: 'app-games-results',
  imports: [GameCharts, GameList],
  host: { class: 'block space-y-6' },
  template: `
    @if (games().length > 0) {
      <app-game-charts [games]="games()" />
    }
    <app-game-list [games]="games()" [error]="error()" (changed)="changed.emit()" />
  `,
})
export class GamesResults {
  readonly games = input.required<FoundGame[]>();
  readonly error = input.required<string>();
  readonly changed = output();
}
