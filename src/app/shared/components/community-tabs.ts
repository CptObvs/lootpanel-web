import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { BlackjackRound } from '../blackjack-round';
import { t } from '../i18n/i18n';
import { RouletteRound } from '../roulette-round';

/** Switches between the leaderboard with the chat, the games, the casino and the shop. */
@Component({
  selector: 'app-community-tabs',
  imports: [RouterLink, RouterLinkActive],
  host: { class: 'mb-5 block' },
  template: `
    <nav class="tabs" [attr.aria-label]="t().nav.community">
      <a
        routerLink="/community"
        routerLinkActive
        ariaCurrentWhenActive="page"
        [routerLinkActiveOptions]="{ exact: true }"
        >{{ t().play.overview }}</a
      >
      <a routerLink="/community/mine" routerLinkActive ariaCurrentWhenActive="page">{{
        t().mine.title
      }}</a>
      <a
        class="relative"
        routerLink="/community/casino"
        routerLinkActive
        ariaCurrentWhenActive="page"
        >{{ t().casino.title }}
        @if (players(); as count) {
          <!-- Takes no space, as rounds can be short and the tabs should not move. -->
          <span
            class="absolute top-0.5 -right-1.5 min-w-4 rounded bg-raised px-1 text-center text-xs leading-4 text-ink tabular-nums inset-ring inset-ring-line-strong"
            [title]="t().casino.playing(count)"
            ><span aria-hidden="true">{{ count }}</span
            ><span class="sr-only">{{ t().casino.playing(count) }}</span></span
          >
        }
      </a>
      <a routerLink="/community/shop" routerLinkActive ariaCurrentWhenActive="page">{{
        t().shop.title
      }}</a>
    </nav>
  `,
})
export class CommunityTabs {
  protected readonly t = t;
  private readonly roulette = inject(RouletteRound);
  private readonly blackjack = inject(BlackjackRound);
  /** At both tables, so that others can join. */
  protected readonly players = computed(() => {
    const players = [
      ...(this.roulette.table()?.players ?? []),
      ...(this.blackjack.table()?.players ?? []),
    ];
    return new Set(players.map(({ user_id }) => user_id)).size;
  });
}
