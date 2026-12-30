import { Component, inject, signal } from '@angular/core';
import { type BlackjackRound, CasinoService } from '../../shared/casino.service';
import { Button } from '../../shared/components/button';
import { CommunityTabs } from '../../shared/components/community-tabs';
import { ErrorView } from '../../shared/components/error-view';
import { LoadingView } from '../../shared/components/loading-view';
import { PageHeader } from '../../shared/components/page-header';
import { t } from '../../shared/i18n/i18n';
import { lastingResource } from '../../shared/lasting-resource';
import { storedChoice } from '../../shared/stored-choice';
import { BlackjackTable } from './components/blackjack-table';
import { CoinPanel } from './components/coin-panel';
import { DailyLock } from './components/daily-lock';
import { RouletteTable } from './components/roulette-table';

const GAMES = ['roulette', 'blackjack'] as const;

/** Games of chance for coins and the lock of the day. Nobody can buy coins, and the first visit says so. */
@Component({
  selector: 'app-casino',
  imports: [
    BlackjackTable,
    Button,
    CoinPanel,
    CommunityTabs,
    DailyLock,
    ErrorView,
    LoadingView,
    PageHeader,
    RouletteTable,
  ],
  template: `
    <app-page-header class="mb-4" [title]="t().nav.community" />
    <app-community-tabs />
    @if (casino.value(); as value) {
      <div class="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <section class="panel min-w-0 overflow-hidden" [attr.aria-label]="t().casino.title">
          @if (accepted.value() === 'yes') {
            <div class="border-b border-line p-4">
              <div class="segments" role="group" [attr.aria-label]="t().play.game">
                @for (option of games; track option) {
                  <button
                    type="button"
                    [attr.aria-pressed]="game.value() === option"
                    (click)="game.set(option)"
                  >
                    {{ t().casino.games[option] }}
                  </button>
                }
              </div>
            </div>
            <!-- Hidden, not removed, because the wheel may still be turning. -->
            <app-roulette-table
              [hidden]="game.value() !== 'roulette'"
              [coins]="value.coins"
              (played)="setCoins($event)"
              (failed)="casino.reload()"
            />
            <app-blackjack-table
              [hidden]="game.value() !== 'blackjack'"
              [coins]="value.coins"
              [round]="value.round"
              (played)="setRound($event)"
              (failed)="casino.reload()"
            />
          } @else {
            <div class="max-w-xl p-6">
              <h2 class="panel-title">{{ t().casino.noticeTitle }}</h2>
              <p class="mt-2 text-sm">{{ t().casino.notice }}</p>
              <label class="mt-4 flex cursor-pointer items-center gap-3 text-sm">
                <input
                  #box
                  type="checkbox"
                  class="size-5 accent-brand"
                  (change)="isChecked.set(box.checked)"
                />
                {{ t().casino.understood }}
              </label>
              <app-button class="mt-4" [disabled]="!isChecked()" (click)="accepted.set('yes')">{{
                t().casino.enter
              }}</app-button>
            </div>
          }
        </section>
        <div class="space-y-5">
          <app-coin-panel [casino]="value" />
          <app-daily-lock (solved)="casino.reload()" />
        </div>
      </div>
    } @else if (casino.error()) {
      <app-error-view [message]="casino.error()" />
    } @else {
      <app-loading-view />
    }
  `,
})
export class CasinoComponent {
  protected readonly t = t;
  protected readonly games = GAMES;
  private readonly api = inject(CasinoService);
  protected readonly casino = lastingResource({ loader: () => this.api.overview() });
  protected readonly game = storedChoice('casino-game', GAMES, 'roulette');
  protected readonly accepted = storedChoice('casino-accepted', ['no', 'yes'], 'no');
  protected readonly isChecked = signal(false);

  protected setCoins(coins: number): void {
    this.casino.set({ ...this.casino.value()!, coins });
    this.casino.reload();
  }

  protected setRound(round: BlackjackRound): void {
    this.casino.set({ ...this.casino.value()!, coins: round.coins, round });
    if (round.result) this.casino.reload();
  }
}
