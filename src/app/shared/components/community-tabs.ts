import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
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
      <a routerLink="/community/lock" routerLinkActive ariaCurrentWhenActive="page">{{
        t().play.lockTab
      }}</a>
      <a routerLink="/community/casino" routerLinkActive ariaCurrentWhenActive="page"
        >{{ t().casino.title }}
        @if (players(); as count) {
          <span class="tag ml-1 tabular-nums" [title]="t().casino.playing(count)"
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
  private readonly round = inject(RouletteRound);
  /** Who waits for the wheel, so that others can join. */
  protected readonly players = computed(() => this.round.table()?.players.length ?? 0);
}
