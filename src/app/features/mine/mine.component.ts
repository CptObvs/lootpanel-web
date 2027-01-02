import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { CommunityTabs } from '../../shared/components/community-tabs';
import { ErrorView } from '../../shared/components/error-view';
import { LoadingView } from '../../shared/components/loading-view';
import { PageHeader } from '../../shared/components/page-header';
import { t } from '../../shared/i18n/i18n';
import { formatShort } from '../../shared/numbers';
import { ToastService } from '../../shared/toast.service';
import { MineNumbers } from './components/mine-numbers';
import { MineJourney } from './components/mine-journey';
import { MineRelics } from './components/mine-relics';
import { MineScene } from './components/mine-scene';
import { MineShared } from './components/mine-shared';
import { MineShop } from './components/mine-shop';
import { MineSkills } from './components/mine-skills';
import { MineGame } from './mine-game';
import { shareOfGoal } from './mine-look';

const VIEWS = ['skills', 'relics', 'journey', 'together', 'numbers'] as const;

/** A game to click and wait. Its gold only counts here, but it also brings a few coins every hour. */
@Component({
  selector: 'app-mine',
  imports: [
    CommunityTabs,
    ErrorView,
    LoadingView,
    MineNumbers,
    MineJourney,
    MineRelics,
    MineScene,
    MineShared,
    MineShop,
    MineSkills,
    PageHeader,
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
            } @else if (game.isOffline()) {
              <p class="border-t border-line bg-surface px-4 py-3 text-sm text-muted" role="status">
                {{ t().mine.offline }}
              </p>
            }
          </section>
          <section class="panel max-lg:order-3" [attr.aria-label]="t().mine.views[view()]">
            <div class="border-b border-line p-4">
              <div class="segments w-fit" role="group">
                @for (option of views; track option) {
                  <button
                    type="button"
                    [attr.aria-pressed]="view() === option"
                    class="relative max-sm:px-2.5!"
                    (click)="view.set(option)"
                  >
                    {{ t().mine.views[option] }}
                    @if (waiting()[option]) {
                      <i class="mine-dot" aria-hidden="true"></i>
                    }
                    @if (option === 'together' && mine.shared.others > 0) {
                      <i
                        class="ml-1 inline-block size-2 rounded-full bg-good"
                        aria-hidden="true"
                      ></i>
                      <span class="sr-only">{{
                        t().mine.shared.together(mine.shared.others, mine.shared.together)
                      }}</span>
                    }
                  </button>
                }
              </div>
            </div>
            @switch (view()) {
              @case ('skills') {
                <app-mine-skills [mine]="mine" />
              }
              @case ('relics') {
                <app-mine-relics [mine]="mine" />
              }
              @case ('together') {
                <app-mine-shared [mine]="mine" />
              }
              @case ('journey') {
                <app-mine-journey [mine]="mine" />
              }
              @case ('numbers') {
                <app-mine-numbers [mine]="mine" />
              }
            }
          </section>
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
  protected readonly views = VIEWS;
  protected readonly view = signal<(typeof VIEWS)[number]>('skills');
  protected readonly game = inject(MineGame);
  /** Where something can be taken right now. */
  protected readonly waiting = computed((): Partial<Record<(typeof VIEWS)[number], boolean>> => {
    const mine = this.game.state();
    return {
      skills: mine?.perks.some(({ price, open }) => open && price !== null && price <= mine.stars),
      relics: !!mine?.chests,
      journey: mine?.goals.some((goal) => shareOfGoal(goal) === 1),
    };
  });
  private readonly toast = inject(ToastService);

  constructor() {
    effect(() => {
      const { away, shared } = this.game.state() ?? {};
      if (shared && shared.finished > 0) {
        const text = t().mine.shared.finished(shared.finished, shared.finished * shared.coins);
        untracked(() => this.toast.show(text, 'success'));
      }
      if (away)
        untracked(() =>
          this.toast.show(
            away.gold > 0
              ? t().mine.away(formatShort(away.gold), away.coins)
              : t().mine.awayCoins(away.coins),
            'success',
          ),
        );
    });
  }
}
