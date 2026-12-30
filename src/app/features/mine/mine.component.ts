import { Component, effect, inject, untracked } from '@angular/core';
import { CommunityTabs } from '../../shared/components/community-tabs';
import { ErrorView } from '../../shared/components/error-view';
import { LoadingView } from '../../shared/components/loading-view';
import { PageHeader } from '../../shared/components/page-header';
import { Sprite } from '../../shared/components/sprite';
import { t } from '../../shared/i18n/i18n';
import { formatShort } from '../../shared/numbers';
import { ToastService } from '../../shared/toast.service';
import { MineScene } from './components/mine-scene';
import { MineShop } from './components/mine-shop';
import { MineStars } from './components/mine-stars';
import { MineGame } from './mine-game';

/** From this chest on, the next goal is in sight. */
const SHOWS_STARS_FROM = 10;

/** A game to click and wait. Its gold only counts here, the chests also pay a few coins a day. */
@Component({
  selector: 'app-mine',
  imports: [
    CommunityTabs,
    ErrorView,
    LoadingView,
    MineScene,
    MineShop,
    MineStars,
    PageHeader,
    Sprite,
  ],
  providers: [MineGame],
  template: `
    <app-page-header class="mb-4" [title]="t().nav.community" />
    <app-community-tabs />
    @if (game.state(); as mine) {
      <div class="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div class="flex min-w-0 flex-col gap-5 max-lg:contents">
          <section
            class="overflow-hidden rounded-xl border border-line shadow-panel max-lg:order-1"
            [attr.aria-label]="t().mine.title"
          >
            <app-mine-scene [mine]="mine" />
            @if (game.error()) {
              <p class="bg-surface p-4 text-sm text-bad" role="alert">{{ game.error() }}</p>
            }
          </section>
          @if (mine.depth >= showsStarsFrom || mine.stars_earned > 0) {
            <app-mine-stars class="max-lg:order-3" [mine]="mine" />
          }
          @if (mine.best.length > 1) {
            <section class="panel p-4 max-lg:order-4">
              <h2 class="panel-title">{{ t().mine.best }}</h2>
              <ol class="mt-2 space-y-1.5 text-sm">
                @for (score of mine.best; track score.username) {
                  <li class="flex items-center gap-2">
                    <span class="min-w-0 truncate">{{ score.username }}</span>
                    @if (score.flair; as flair) {
                      <app-sprite class="size-4 shrink-0" [name]="flair" />
                    }
                    <span class="ml-auto shrink-0 text-muted tabular-nums">{{
                      t().mine.chest(score.depth)
                    }}</span>
                  </li>
                }
              </ol>
            </section>
          }
        </div>
        <app-mine-shop class="max-lg:order-2" [mine]="mine" />
      </div>
    } @else if (game.error()) {
      <app-error-view [message]="game.error()" />
    } @else {
      <app-loading-view />
    }
  `,
})
export class MineComponent {
  protected readonly t = t;
  protected readonly showsStarsFrom = SHOWS_STARS_FROM;
  protected readonly game = inject(MineGame);
  private readonly toast = inject(ToastService);

  constructor() {
    effect(() => {
      const away = this.game.state()?.away;
      if (away) untracked(() => this.toast.show(t().mine.away(formatShort(away.gold)), 'success'));
    });
  }
}
