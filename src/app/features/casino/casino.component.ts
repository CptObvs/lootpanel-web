import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { BlackjackRound } from '../../shared/blackjack-round';
import { CasinoService } from '../../shared/casino.service';
import { Button } from '../../shared/components/button';
import { ChatPanel } from '../../shared/components/chat-panel';
import { CommunityTabs } from '../../shared/components/community-tabs';
import { ErrorView } from '../../shared/components/error-view';
import { Icon } from '../../shared/components/icon';
import { LoadingView } from '../../shared/components/loading-view';
import { PageHeader } from '../../shared/components/page-header';
import { Sprite } from '../../shared/components/sprite';
import { flyTo } from '../../shared/effects';
import { t } from '../../shared/i18n/i18n';
import { lastingResource } from '../../shared/lasting-resource';
import { formatNumber } from '../../shared/numbers';
import { RouletteRound } from '../../shared/roulette-round';
import { storedChoice } from '../../shared/stored-choice';
import { xpFor } from './casino-xp';
import { BlackjackTable } from './components/blackjack-table';
import { CasinoLevel } from './components/casino-level';
import { CoinPanel } from './components/coin-panel';
import { RouletteTable } from './components/roulette-table';
import { sounds } from './sounds';

const GAMES = ['roulette', 'blackjack'] as const;

/** Games of chance for coins. Nobody can buy coins, and the first visit says so. */
@Component({
  selector: 'app-casino',
  imports: [
    BlackjackTable,
    Button,
    CasinoLevel,
    ChatPanel,
    CoinPanel,
    CommunityTabs,
    ErrorView,
    Icon,
    LoadingView,
    PageHeader,
    RouletteTable,
    Sprite,
  ],
  template: `
    <app-page-header class="mb-4" [title]="t().nav.community" />
    <app-community-tabs />
    @if (casino.value(); as value) {
      <div class="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <section class="panel min-w-0 overflow-clip" [attr.aria-label]="t().casino.title">
          @if (accepted.value() === 'yes') {
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-line p-4">
              <div class="segments" role="group" [attr.aria-label]="t().play.game">
                @for (option of games; track option) {
                  <button
                    type="button"
                    class="relative"
                    [attr.aria-pressed]="game.value() === option"
                    (click)="game.set(option)"
                  >
                    {{ t().casino.games[option] }}
                    @if (playersAt(option); as players) {
                      <span
                        class="absolute -top-2 -right-1 z-1 min-w-4 rounded bg-raised px-1 leading-4 text-ink tabular-nums inset-ring inset-ring-line-strong"
                        [title]="t().casino.playedBy(players)"
                        ><span aria-hidden="true">{{ players.length }}</span
                        ><span class="sr-only">{{ t().casino.playedBy(players) }}</span></span
                      >
                    }
                  </button>
                }
              </div>
              <div class="ml-auto flex items-center gap-2 sm:gap-4">
                <p #balance class="flex items-center gap-2" [title]="t().casino.yourCoins">
                  <app-sprite class="size-6 sm:size-8" name="coin" />
                  <span class="sr-only">{{ t().casino.yourCoins }}</span>
                  <span class="text-2xl leading-none font-extrabold tabular-nums">{{
                    formatNumber(value.coins)
                  }}</span>
                </p>
                <app-button
                  variant="ghost"
                  [label]="sounds.value() === 'on' ? t().casino.soundOff : t().casino.soundOn"
                  (click)="sounds.set(sounds.value() === 'on' ? 'off' : 'on')"
                  ><app-icon [name]="sounds.value() === 'on' ? 'sound' : 'sound-off'"
                /></app-button>
              </div>
            </div>
            <app-casino-level [experience]="value.experience" [planned]="planned()" />
            <!-- Hidden, not removed, because a wheel or a card may still be moving. -->
            <app-roulette-table
              [hidden]="game.value() !== 'roulette'"
              [coins]="value.coins"
              (changed)="casino.reload()"
              (won)="collect($event)"
              (played)="level().collect(xpOf($event.stake), $event.table)"
            />
            <app-blackjack-table
              [hidden]="game.value() !== 'blackjack'"
              [coins]="value.coins"
              (changed)="casino.reload()"
              (won)="collect($event)"
              (played)="level().collect(xpOf($event.stake), $event.table)"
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
          <app-chat-panel class="h-96" />
          <app-coin-panel [casino]="value" />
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
  private readonly tables = { roulette: inject(RouletteRound), blackjack: inject(BlackjackRound) };
  protected readonly casino = lastingResource({ loader: () => this.api.overview() });
  protected readonly game = storedChoice('casino-game', GAMES, 'roulette');
  protected readonly accepted = storedChoice('casino-accepted', ['no', 'yes'], 'no');
  protected readonly isChecked = signal(false);
  protected readonly sounds = sounds;
  protected readonly formatNumber = formatNumber;
  private readonly balance = viewChild<ElementRef<HTMLElement>>('balance');

  protected readonly level = viewChild.required(CasinoLevel);
  private readonly roulette = viewChild(RouletteTable);
  private readonly blackjack = viewChild(BlackjackTable);
  /** The experience that the open table would bring next. */
  protected readonly planned = computed(() => {
    const table = this.game.value() === 'roulette' ? this.roulette() : this.blackjack();
    return this.xpOf(table?.stake() ?? 0);
  });

  protected xpOf(stake: number): number {
    return xpFor(this.casino.value()?.experience.staked_today ?? 0, stake);
  }

  /** Coins fly from the table to the balance. */
  protected collect(table: Element): void {
    const balance = this.balance()?.nativeElement;
    if (balance) flyTo('coin', table, balance);
  }

  /** The names of those at a table, null if there is nobody. */
  protected playersAt(game: (typeof GAMES)[number]): string[] | null {
    const names = this.tables[game].table()?.players.map(({ username }) => username) ?? [];
    // Whoever has split has two hands.
    return names.length > 0 ? [...new Set(names)] : null;
  }
}
