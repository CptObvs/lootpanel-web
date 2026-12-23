import { Component, computed, inject, input, output, signal } from '@angular/core';
import { formatDate } from '../dates';
import { t, translateServerMessage } from '../i18n/i18n';
import { GAME_LAYOUTS, gameLayout, setGameLayout } from '../game-layout';
import {
  filterGames,
  GAME_FILTERS,
  GAME_ORDERS,
  type GameFilter,
  type GameOrder,
  searchGames,
  sortGames,
} from '../game-selection';
import type { FoundGame, FreeGame, GameStore } from '../miner-types';
import { storeName } from '../stores';
import { InstancesService } from '../instances.service';
import { trackLoading } from '../loading';
import { ToastService } from '../toast.service';
import { Button } from './button';
import { CopyableCode } from './copyable-code';
import { GameCover } from './game-cover';
import { Icon } from './icon';
import { Sprite } from './sprite';
import { StoreIcon } from './store-icon';

const INITIAL_COUNT = 12;

/** Games that the bots have found, as tiles or as a list. */
@Component({
  selector: 'app-game-list',
  imports: [Button, CopyableCode, GameCover, Icon, Sprite, StoreIcon],
  template: `
    @if (error()) {
      <p class="pb-3 text-sm text-bad" role="alert">{{ error() }}</p>
    }
    @if (games().length > 0) {
      <div class="mb-4 flex flex-wrap items-center gap-2">
        <div
          class="segments max-w-full overflow-x-auto"
          role="group"
          [attr.aria-label]="t().games.filter"
        >
          @for (option of filters; track option) {
            <button
              type="button"
              class="shrink-0 gap-1.5 whitespace-nowrap"
              [attr.aria-pressed]="filter() === option"
              (click)="filter.set(option)"
            >
              {{ t().games.filters[option] }}
              <span class="font-normal tabular-nums">{{ counts()[option] }}</span>
            </button>
          }
        </div>
        <div class="flex min-w-0 grow flex-wrap gap-2 xl:justify-end">
          <input
            type="search"
            class="field min-w-32 flex-1 xl:max-w-48"
            [placeholder]="t().games.search"
            [attr.aria-label]="t().games.search"
            [value]="text()"
            (input)="text.set(searchField.value)"
            #searchField
          />
          @if (stores().length > 1) {
            <select
              class="field w-auto"
              [attr.aria-label]="t().games.store"
              (change)="store.set($any(storeField.value))"
              #storeField
            >
              <option value="">{{ t().games.allStores }}</option>
              @for (option of stores(); track option) {
                <option [value]="option" [selected]="store() === option">
                  {{ storeName(option) }}
                </option>
              }
            </select>
          }
          <select
            class="field w-auto max-sm:flex-1"
            [attr.aria-label]="t().games.order"
            (change)="order.set($any(orderField.value))"
            #orderField
          >
            @for (option of orders; track option) {
              <option [value]="option" [selected]="order() === option">
                {{ t().games.orders[option] }}
              </option>
            }
          </select>
          <div class="segments" role="group" [attr.aria-label]="t().games.layout">
            @for (option of layouts; track option) {
              <button
                type="button"
                [attr.aria-label]="t().games.layouts[option]"
                [title]="t().games.layouts[option]"
                [attr.aria-pressed]="layout() === option"
                (click)="setLayout(option)"
              >
                <app-icon [name]="option" />
              </button>
            }
          </div>
        </div>
      </div>
    }
    <ul
      [class]="
        layout() === 'list'
          ? 'divide-y divide-line'
          : 'grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-[repeat(auto-fill,minmax(12rem,1fr))]'
      "
    >
      @for (game of visible(); track key(game)) {
        <li class="relative flex" [class]="layout() === 'list' ? 'gap-3 py-3' : 'flex-col gap-2'">
          <app-game-cover
            class="shrink-0"
            [class]="layout() === 'list' ? 'w-28 self-start' : 'w-full'"
            [class.opacity-60]="game.state === 'open'"
            [class.grayscale]="game.state === 'open'"
            [game]="game"
          />
          <div
            class="min-w-0 flex-1 text-xs text-muted"
            [class]="
              layout() === 'list' ? 'sm:flex sm:items-start sm:justify-between sm:gap-6' : ''
            "
          >
            <div class="min-w-0">
              <h3 class="line-clamp-2 text-sm font-semibold text-ink">
                @if (game.url) {
                  <a
                    [href]="game.url"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="underline-offset-2 after:absolute after:inset-0 hover:underline"
                    >{{ game.title }}
                    <app-icon name="external" class="size-3.5 align-[-0.125em] text-muted"
                  /></a>
                } @else {
                  {{ game.title }}
                }
              </h3>
              <p class="mt-0.5">
                @if (game.state === 'claimed') {
                  <app-icon name="check" class="size-3.5 align-[-0.2em] text-good" />
                  <span class="sr-only">{{ t().games.claimed }}: </span>
                }
                <app-store-icon
                  [store]="game.store"
                  class="mx-0.5 inline-block size-3.5 align-[-0.15em]"
                />
                {{ storeName(game.store) }}
                @if (game.time) {
                  · {{ formatDate(game.time) }}
                }
              </p>
              @if (game.state !== 'claimed') {
                <p [class.text-warn]="game.state === 'open'">
                  {{ t().games[game.state] }}
                  @if (game.state === 'open' && reason(game); as reason) {
                    · {{ reason }}
                  }
                </p>
              }
            </div>
            @if (game.code) {
              <div class="shrink-0">
                <p class="mt-1.5" [class.sm:mt-0]="layout() === 'list'">
                  {{ t().games.redeem(game.redeem_on) }}
                </p>
                <!-- Above the link, which covers the whole game -->
                <app-copyable-code class="relative z-1 mt-1 w-fit" [text]="game.code" />
                <label class="relative z-1 mt-2 flex w-fit cursor-pointer items-center gap-2 py-1">
                  <input
                    #redeemed
                    type="checkbox"
                    class="size-4"
                    [checked]="game.redeemed"
                    [disabled]="saving()"
                    (change)="markCode(game, redeemed)"
                  />
                  {{ t().games.redeemed }}
                </label>
              </div>
            }
          </div>
        </li>
      } @empty {
        <li class="col-span-full flex items-center gap-3 text-sm text-muted">
          <app-sprite name="ghost" class="size-12" />
          {{ games().length > 0 ? t().games.noMatch : t().games.empty }}
        </li>
      }
    </ul>
    @if (visible().length < selected().length) {
      <app-button variant="secondary" class="mt-5" (click)="showsAll.set(true)">{{
        t().games.showAll(selected().length)
      }}</app-button>
    }
  `,
})
export class GameList {
  readonly games = input.required<FoundGame[]>();
  readonly error = input('');
  /** The games have to be loaded again. */
  readonly changed = output();
  protected readonly t = t;
  protected readonly formatDate = formatDate;
  protected readonly storeName = storeName;
  protected readonly filters = GAME_FILTERS;
  protected readonly orders = GAME_ORDERS;
  protected readonly layouts = GAME_LAYOUTS;
  protected readonly layout = gameLayout;
  protected readonly setLayout = setGameLayout;

  protected readonly text = signal('');
  protected readonly store = signal<GameStore | ''>('');
  protected readonly filter = signal<GameFilter>('all');
  protected readonly order = signal<GameOrder>('newest');
  protected readonly showsAll = signal(false);

  protected readonly stores = computed(() => [...new Set(this.games().map(({ store }) => store))]);
  private readonly found = computed(() => searchGames(this.games(), this.text(), this.store()));
  protected readonly counts = computed(
    () =>
      Object.fromEntries(
        GAME_FILTERS.map((filter) => [filter, filterGames(this.found(), filter).length]),
      ) as Record<GameFilter, number>,
  );
  protected readonly selected = computed(() =>
    sortGames(filterGames(this.found(), this.filter()), this.order()),
  );
  protected readonly visible = computed(() =>
    this.showsAll() ? this.selected() : this.selected().slice(0, INITIAL_COUNT),
  );
  private readonly instances = inject(InstancesService);
  private readonly toast = inject(ToastService);
  protected readonly saving = signal(false);

  protected markCode({ instance_id, code, redeemed }: FoundGame, box: HTMLInputElement): void {
    trackLoading(this.saving, this.instances.markCode(instance_id, code!, box.checked)).then(
      () => this.changed.emit(),
      (error: Error) => {
        box.checked = redeemed;
        this.toast.showError(error);
      },
    );
  }

  /** Keeps the elements of a game when others appear or go. */
  protected readonly key = ({ instance_id, store, title, time }: FoundGame) =>
    [instance_id, store, title, time].join();
  /** E.g. "failed:missing_base" becomes "missing base". */
  protected readonly reason = (game: FreeGame) =>
    translateServerMessage(game.detail.replace(/^(failed|skipped): */, '').replace(/[-_]/g, ' '));
}
