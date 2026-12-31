import { Component, effect, inject, input, model, signal } from '@angular/core';
import { t } from '../i18n/i18n';
import { ShopService, type StoreGame } from '../shop.service';
import { storeName } from '../stores';
import { Icon } from './icon';
import { StoreIcon } from './store-icon';

const MIN_LENGTH = 2;
/** So that not every letter is a search. */
const DELAY_MS = 300;

/** A name that can be typed freely. If a store has a game with that name, it can be chosen and is linked. */
@Component({
  selector: 'app-game-field',
  imports: [Icon, StoreIcon],
  host: { class: 'block' },
  template: `
    <label [for]="fieldId()" class="field-label">{{ t().shop.name }}</label>
    <input
      type="text"
      class="field"
      pattern=".*\\S.*"
      required
      maxlength="100"
      autocomplete="off"
      [id]="fieldId()"
      [value]="title()"
      [placeholder]="t().shop.searchGame"
      [attr.aria-describedby]="fieldId() + '-games'"
      (input)="type($any($event.target).value)"
    />
    <div [id]="fieldId() + '-games'" aria-live="polite">
      @if (game(); as chosen) {
        <a
          class="mt-2 inline-flex items-center gap-2 text-sm text-brand hover:underline"
          target="_blank"
          rel="noopener noreferrer"
          [href]="chosen.url"
        >
          <app-store-icon class="size-4" [store]="chosen.store" />{{
            t().shop.linkedTo(storeName(chosen.store))
          }}<app-icon name="external" />
        </a>
      } @else if (found().length > 0) {
        <ul
          class="mt-1 max-h-56 divide-y divide-line overflow-y-auto rounded-lg border border-line"
          [attr.aria-label]="t().shop.foundGames"
        >
          @for (option of found(); track option.url) {
            <li>
              <button
                type="button"
                class="flex min-h-11 w-full cursor-pointer items-center gap-3 px-3 py-2 text-left text-sm hover:bg-raised"
                (click)="choose(option)"
              >
                <app-store-icon class="size-5 text-muted" [store]="option.store" />
                <span class="min-w-0 flex-1 break-words">{{ option.title }}</span>
                <span class="text-xs text-muted">{{ storeName(option.store) }}</span>
              </button>
            </li>
          }
        </ul>
      }
    </div>
  `,
})
export class GameField {
  protected readonly t = t;
  protected readonly storeName = storeName;
  private readonly shop = inject(ShopService);
  readonly fieldId = input.required<string>();
  readonly title = model('');
  /** Null as long as none is chosen. */
  readonly game = model<StoreGame | null>(null);
  protected readonly found = signal<StoreGame[]>([]);

  constructor() {
    effect((onCleanup) => {
      const text = this.title().trim();
      if (this.game() || text.length < MIN_LENGTH) {
        this.found.set([]);
        return;
      }
      let isOutdated = false;
      const timer = setTimeout(() => {
        this.shop.searchGames(text).then(
          (games) => !isOutdated && this.found.set(games),
          // The name is enough without a link.
          () => !isOutdated && this.found.set([]),
        );
      }, DELAY_MS);
      onCleanup(() => {
        isOutdated = true;
        clearTimeout(timer);
      });
    });
  }

  protected type(text: string): void {
    this.game.set(null);
    this.title.set(text);
  }

  protected choose(game: StoreGame): void {
    this.title.set(game.title.slice(0, 100));
    this.game.set(game);
  }
}
