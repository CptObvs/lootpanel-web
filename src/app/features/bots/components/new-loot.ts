import {
  Component,
  computed,
  effect,
  type ElementRef,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { Button } from '../../../shared/components/button';
import { GameCover } from '../../../shared/components/game-cover';
import { Icon } from '../../../shared/components/icon';
import { Sprite } from '../../../shared/components/sprite';
import { burst } from '../../../shared/effects';
import { t } from '../../../shared/i18n/i18n';
import { InstanceList } from '../../../shared/instance-list';
import { botTypeInfo, type FoundGame } from '../../../shared/miner-types';
import { injectFreeGames } from '../../../shared/results';
import { storedText } from '../../../shared/stored-choice';

const MAX_COVERS = 6;

const newestOf = (games: FoundGame[]): string =>
  games.reduce((newest, { time }) => (time && time > newest ? time : newest), '');

/** Games that the bots have claimed since the user looked the last time, in a chest to open. */
@Component({
  selector: 'app-new-loot',
  imports: [Button, GameCover, Icon, RouterLink, Sprite],
  host: { class: 'block empty:hidden' },
  template: `
    @if (unpacked().length > 0) {
      <section class="panel p-4">
        <div class="flex items-center gap-3">
          <span #chest><app-sprite class="size-10" name="openChest" /></span>
          <h2 class="panel-title flex-1">{{ t().unpack.title(unpacked().length) }}</h2>
          <app-button variant="ghost" [label]="t().common.close" (click)="unpacked.set([])"
            ><app-icon name="close"
          /></app-button>
        </div>
        <ul class="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          @for (game of covers(); track $index) {
            <li class="unpacked" [style.animation-delay.ms]="$index * 120">
              <a [routerLink]="['/instances', game.instance_id]" class="block hover:underline">
                <app-game-cover class="w-full" [game]="game" />
                <span class="mt-1 block truncate text-sm font-medium">{{ game.title }}</span>
                @if (game.code && !game.redeemed) {
                  <span class="block text-xs text-warn">{{ t().unpack.code }}</span>
                }
              </a>
            </li>
          }
        </ul>
        @if (unpacked().length > covers().length) {
          <p class="mt-2 text-sm text-muted">
            {{ t().unpack.more(unpacked().length - covers().length) }}
          </p>
        }
      </section>
    } @else if (fresh().length > 0) {
      <div class="panel flex items-center gap-3 py-2 pr-2 pl-4">
        <app-sprite class="size-10 shrink-0" name="chest" />
        <p class="min-w-0 flex-1 font-semibold">{{ t().unpack.title(fresh().length) }}</p>
        <app-button (click)="unpack()">{{ t().unpack.open }}</app-button>
      </div>
    }
  `,
})
export class NewLoot {
  protected readonly t = t;
  private readonly list = inject(InstanceList);
  private readonly results = injectFreeGames(
    computed(() =>
      this.list
        .own()
        .filter((bot) => {
          const { hasStoreLogins, hasSteamCards } = botTypeInfo(bot.miner_type);
          return hasStoreLogins || hasSteamCards;
        })
        .map(({ id }) => id),
    ),
  );
  private readonly claimed = computed(() =>
    this.results.games().filter(({ state, time }) => state === 'claimed' && time),
  );
  /** Time of the newest game that the user has unpacked. */
  private readonly seen = storedText(`loot-seen-${inject(AuthService).currentUser()?.id}`);
  protected readonly fresh = computed(() => {
    const seen = this.seen.value();
    if (!seen) return [];
    return this.claimed()
      .filter(({ time }) => time! > seen)
      .sort((a, b) => b.time!.localeCompare(a.time!));
  });
  protected readonly unpacked = signal<FoundGame[]>([]);
  protected readonly covers = computed(() => this.unpacked().slice(0, MAX_COVERS));
  private readonly chest = viewChild<ElementRef<HTMLElement>>('chest');

  constructor() {
    // What was there before the first visit is not new.
    effect(() => {
      if (!this.results.loaded() || this.results.error() || this.list.loading()) return;
      const start = newestOf(this.claimed()) || new Date().toISOString();
      untracked(() => {
        if (!this.seen.value()) this.seen.set(start);
      });
    });
    effect(() => burst(this.chest()?.nativeElement));
  }

  protected unpack(): void {
    const games = this.fresh();
    this.unpacked.set(games);
    this.seen.set(newestOf(games));
  }
}
