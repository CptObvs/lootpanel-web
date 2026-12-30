import { Component, computed, input } from '@angular/core';
import { t } from '../i18n/i18n';
import type { Instance } from '../miner-types';
import { injectSteamGames } from '../results';
import { isWanted } from '../steam-choice';
import { CardFigure, type FigureSize } from './card-figure';

/** How many trading cards a Steam bot has collected, and what it is doing. */
@Component({
  selector: 'app-steam-summary',
  imports: [CardFigure],
  host: { class: 'block space-y-1 empty:hidden' },
  template: `
    @if (total() > 0) {
      <app-card-figure
        sprite="cards"
        [size]="size()"
        [value]="collected()"
        [label]="t().steam.ofCards(total())"
      />
    }
    @if (activity(); as text) {
      <p class="truncate text-sm text-muted" [title]="text">{{ text }}</p>
    }
  `,
})
export class SteamSummary {
  protected readonly t = t;
  readonly instance = input.required<Instance>();
  readonly size = input<FigureSize>('card');
  private readonly games = injectSteamGames(computed(() => this.instance().id));
  protected readonly collected = computed(() =>
    (this.games.value() ?? []).reduce((sum, game) => sum + game.cards_collected, 0),
  );
  /** Without the cards of games that are left out. */
  protected readonly total = computed(() =>
    (this.games.value() ?? [])
      .filter((game) => isWanted(this.instance(), game))
      .reduce((sum, game) => sum + game.cards_left, this.collected()),
  );
  private readonly isDone = computed(() => {
    const games = this.games.value() ?? [];
    return games.length > 0 && games.every(({ cards_left }) => cards_left === 0);
  });
  protected readonly activity = computed(() => {
    const state = this.instance().steam_state;
    if (!state?.signed_in) return '';
    if (state.paused) return t().steam.paused;
    if (state.account_in_use) return t().steam.accountInUse;
    const [first, ...others] = state.farming;
    if (!first) return this.isDone() ? t().steam.nothingLeft : '';
    return t().steam.farming(first, others.length, state.hours_left);
  });
}
