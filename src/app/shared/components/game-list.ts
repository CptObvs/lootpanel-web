import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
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
import { ShareCodeDialog } from './share-code-dialog';
import { Sprite } from './sprite';
import { StoreIcon } from './store-icon';

/** How many of the newest games are shown at first. */
const PREVIEW_SIZE = 8;
const PAGE_SIZE = 24;

/** Games that a bot has found: the newest ones, and on request all of them with a search. */
@Component({
  selector: 'app-game-list',
  imports: [
    NgTemplateOutlet,
    Button,
    CopyableCode,
    GameCover,
    Icon,
    ShareCodeDialog,
    Sprite,
    StoreIcon,
  ],
  host: { class: 'block' },
  template: `
    @if (error()) {
      <p class="pb-3 text-sm text-bad" role="alert">{{ error() }}</p>
    }
    <section #section>
      <div class="mb-3 flex items-baseline justify-between gap-3">
        <h2 class="panel-title">{{ t().games.loot }}</h2>
        @if (showsAll() || selected().length > previewSize) {
          <button
            type="button"
            class="link text-sm"
            [attr.aria-expanded]="showsAll()"
            (click)="toggleAll()"
          >
            {{ showsAll() ? t().common.showLess : t().games.showAll(selected().length) }}
          </button>
        }
      </div>
      @if (showsAll() || filters().length > 0) {
        <div class="mb-4 flex flex-wrap items-center gap-2">
          @if (filters().length > 0) {
            <div
              class="segments max-w-full overflow-x-auto"
              role="group"
              [attr.aria-label]="t().games.filter"
            >
              @for (option of filters(); track option) {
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
          }
          @if (showsAll()) {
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
                    [disabled]="filter() === 'code'"
                    (click)="setLayout(option)"
                  >
                    <app-icon [name]="option" />
                  </button>
                }
              </div>
            </div>
          }
        </div>
      }
      <ul
        [class]="
          asRows() ? 'divide-y divide-line' : 'grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4'
        "
      >
        @for (game of visible(); track key(game)) {
          <li class="relative flex" [class]="asRows() ? 'gap-3 py-3' : 'flex-col gap-2'">
            <app-game-cover
              class="shrink-0"
              [class]="asRows() ? 'w-28 self-start' : 'w-full'"
              [class.opacity-60]="game.state === 'open'"
              [class.grayscale]="game.state === 'open'"
              [game]="game"
            />
            <div
              class="min-w-0 flex-1 text-xs text-muted"
              [class]="asRows() ? 'sm:flex sm:items-start sm:justify-between sm:gap-6' : ''"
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
                      @if (asRows()) {
                        <app-icon name="external" class="size-3.5 align-[-0.125em] text-muted" />
                      }
                    </a>
                  } @else {
                    {{ game.title }}
                  }
                </h3>
                <p class="mt-0.5">
                  @if (game.state === 'claimed') {
                    <span class="sr-only">{{ t().games.claimed }}: </span>
                  }
                  <app-store-icon
                    [store]="game.store"
                    class="mr-0.5 inline-block size-3.5 align-[-0.15em]"
                  />
                  <span [class.sr-only]="!asRows()">{{ storeName(game.store) }}</span>
                  @if (game.time) {
                    {{ asRows() ? '· ' : '' }}{{ formatDate(game.time) }}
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
                @if (game.owned_at && !game.redeemed) {
                  <p class="mt-0.5 font-semibold text-ink">
                    {{ t().games.ownedAt(storeName(game.owned_at)) }}
                  </p>
                }
                @if (filter() === 'code') {
                  <ng-container [ngTemplateOutlet]="code" />
                } @else {
                  <details class="relative z-1">
                    <summary
                      class="w-fit list-none py-1 pointer-coarse:py-3 [&::-webkit-details-marker]:hidden"
                    >
                      <span class="link">{{
                        game.redeemed ? t().games.redeemed : t().games.showCode
                      }}</span>
                    </summary>
                    <ng-container [ngTemplateOutlet]="code" />
                  </details>
                }
                <!-- Above the link, which covers the whole game -->
                <ng-template #code>
                  <div class="shrink-0">
                    <p class="mt-1.5 sm:mt-0">
                      @if (game.redeem_url) {
                        <a
                          [href]="game.redeem_url"
                          target="_blank"
                          rel="noopener noreferrer"
                          class="link relative z-1"
                          >{{ t().games.redeem(game.redeem_on) }}
                          <app-icon name="external" class="size-3.5 align-[-0.125em]"
                        /></a>
                      } @else {
                        {{ t().games.redeem(game.redeem_on) }}
                      }
                    </p>
                    <app-copyable-code class="relative z-1 mt-1 w-fit" [text]="game.code" />
                    <label
                      class="relative z-1 mt-1 flex w-fit cursor-pointer items-center gap-2 py-1"
                    >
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
                    @if (canShare() && !game.redeemed) {
                      <button
                        type="button"
                        class="link relative z-1 py-1 pointer-coarse:min-h-11"
                        (click)="sharing.set(game)"
                      >
                        {{ t().games.share }}
                      </button>
                    }
                  </div>
                </ng-template>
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
      @if (showsAll() && pageCount() > 1) {
        <nav
          class="mt-5 flex items-center justify-center gap-3 text-sm"
          [attr.aria-label]="t().games.pages"
        >
          <app-button
            variant="secondary"
            [label]="t().games.previousPage"
            [disabled]="page() === 0"
            (click)="turnTo(page() - 1, section)"
          >
            <app-icon name="chevron-left" />
          </app-button>
          <span class="tabular-nums" aria-live="polite">{{
            t().games.page(page() + 1, pageCount())
          }}</span>
          <app-button
            variant="secondary"
            [label]="t().games.nextPage"
            [disabled]="page() + 1 === pageCount()"
            (click)="turnTo(page() + 1, section)"
          >
            <app-icon name="chevron-right" />
          </app-button>
        </nav>
      }
    </section>
    @if (sharing(); as game) {
      <app-share-code-dialog [game]="game" (shared)="changed.emit()" (close)="sharing.set(null)" />
    }
  `,
})
export class GameList {
  readonly games = input.required<FoundGame[]>();
  readonly error = input('');
  /** Whether the user may give codes to the others. */
  readonly canShare = input(false);
  /** The games have to be loaded again. */
  readonly changed = output();
  protected readonly t = t;
  protected readonly formatDate = formatDate;
  protected readonly storeName = storeName;
  protected readonly previewSize = PREVIEW_SIZE;
  protected readonly orders = GAME_ORDERS;
  protected readonly layouts = GAME_LAYOUTS;
  protected readonly layout = gameLayout;
  protected readonly setLayout = setGameLayout;

  protected readonly sharing = signal<FoundGame | null>(null);
  protected readonly text = signal('');
  protected readonly store = signal<GameStore | ''>('');
  protected readonly filter = signal<GameFilter>('all');
  protected readonly order = signal<GameOrder>('newest');
  protected readonly showsAll = signal(false);
  /** Codes need the space of a row. */
  protected readonly asRows = computed(() => this.layout() === 'list' || this.filter() === 'code');

  /** None as long as all games have been claimed. The chosen one stays when its last game goes. */
  protected readonly filters = computed(() => {
    const has = (filter: GameFilter) => filterGames(this.games(), filter).length > 0;
    if (this.filter() === 'all' && !has('code') && !has('open')) return [];
    return GAME_FILTERS.filter((filter) => filter === this.filter() || has(filter));
  });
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
  protected readonly pageCount = computed(() => Math.ceil(this.selected().length / PAGE_SIZE));
  /** Another selection starts at the first page again. */
  private readonly wantedPage = linkedSignal({
    source: () => [this.text(), this.store(), this.filter(), this.order()].join('\n'),
    computation: () => 0,
  });
  /** The last page disappears when its only game does. */
  protected readonly page = computed(() =>
    Math.max(0, Math.min(this.wantedPage(), this.pageCount() - 1)),
  );
  protected readonly visible = computed(() =>
    this.showsAll()
      ? this.selected().slice(this.page() * PAGE_SIZE, (this.page() + 1) * PAGE_SIZE)
      : this.selected().slice(0, PREVIEW_SIZE),
  );
  private readonly instances = inject(InstancesService);
  private readonly toast = inject(ToastService);
  protected readonly saving = signal(false);

  protected turnTo(page: number, list: HTMLElement): void {
    this.wantedPage.set(page);
    list.scrollIntoView({ block: 'start' });
  }

  protected markCode({ instance_id, code, redeemed }: FoundGame, box: HTMLInputElement): void {
    trackLoading(this.saving, this.instances.markCode(instance_id, code!, box.checked)).then(
      () => this.changed.emit(),
      (error: Error) => {
        box.checked = redeemed;
        this.toast.showError(error);
      },
    );
  }

  /** The short list has no fields to undo a search. */
  protected toggleAll(): void {
    this.showsAll.update((all) => !all);
    if (this.showsAll()) return;
    this.text.set('');
    this.store.set('');
    this.order.set('newest');
  }

  /** Keeps the elements of a game when others appear or go. */
  protected readonly key = ({ instance_id, store, title, time }: FoundGame) =>
    [instance_id, store, title, time].join();
  /** E.g. "failed:key-region" becomes "key region". */
  protected readonly reason = (game: FreeGame) =>
    translateServerMessage(game.detail.replace(/^(failed|skipped): */, '').replace(/[-_]/g, ' '));
}
