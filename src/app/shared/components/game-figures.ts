import { Component, computed, input } from '@angular/core';
import { t } from '../i18n/i18n';
import { filterGames } from '../game-selection';
import type { FreeGame } from '../miner-types';
import { formatNumber } from '../numbers';
import { countSince } from '../periods';
import { KeyFigures } from './key-figures';

/** Claimed games in numbers. */
@Component({
  selector: 'app-game-figures',
  imports: [KeyFigures],
  host: { class: 'block' },
  template: `<app-key-figures [figures]="figures()" />`,
})
export class GameFigures {
  readonly games = input.required<FreeGame[]>();
  protected readonly figures = computed(() => {
    const claimed = filterGames(this.games(), 'claimed');
    const times = claimed.flatMap(({ time }) => time ?? []);
    return [
      { label: t().games.claimed, value: claimed.length },
      { label: t().results.thirtyDays, value: countSince(times, 30) },
      { label: t().games.withCode, value: filterGames(this.games(), 'code').length },
      { label: t().games.open, value: filterGames(this.games(), 'open').length },
    ].map(({ label, value }) => ({ label, value: formatNumber(value) }));
  });
}
