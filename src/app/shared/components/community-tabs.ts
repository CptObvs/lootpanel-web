import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { t } from '../i18n/i18n';

/** Switches between the leaderboard with the chat, the mine, the casino and the shop. */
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
      <a routerLink="/community/casino" routerLinkActive ariaCurrentWhenActive="page">{{
        t().casino.title
      }}</a>
      <a routerLink="/community/shop" routerLinkActive ariaCurrentWhenActive="page">{{
        t().shop.title
      }}</a>
    </nav>
  `,
})
export class CommunityTabs {
  protected readonly t = t;
}
