import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Duels } from '../duels';
import { t } from '../i18n/i18n';

/** Switches between the leaderboard with the chat and the games. */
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
      <a routerLink="/community/games" routerLinkActive ariaCurrentWhenActive="page">
        {{ t().play.title }}
        @if (duels.waiting(); as count) {
          <span class="tag bg-accent text-on-accent" [title]="t().nav.turns(count)">{{
            count
          }}</span>
        }
      </a>
    </nav>
  `,
})
export class CommunityTabs {
  protected readonly t = t;
  protected readonly duels = inject(Duels);
}
