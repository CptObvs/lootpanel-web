import { Component, input, linkedSignal, model } from '@angular/core';
import { t } from '../i18n/i18n';
import type { GameStore } from '../miner-types';
import { ALL_STORES, DEFAULT_STORES, storeName } from '../stores';
import { StoreIcon } from './store-icon';

export interface StoreState {
  text: string;
  /** The user has to log in. */
  isMissing: boolean;
}

@Component({
  selector: 'app-store-picker',
  imports: [StoreIcon],
  host: { class: 'block' },
  template: `
    <div
      [class]="states() ? '' : 'grid grid-cols-2 gap-2'"
      role="group"
      [attr.aria-label]="t().games.stores"
    >
      @for (store of stores(); track store) {
        @let isSelected = selected().includes(store);
        <label
          class="flex min-h-10 cursor-pointer items-center gap-2 text-sm font-semibold"
          [class]="
            states()
              ? 'py-1'
              : 'rounded-md border px-2.5 py-1.5 transition-colors duration-150 ' +
                (isSelected ? 'border-brand bg-raised' : 'border-line hover:border-line-strong')
          "
        >
          <input
            type="checkbox"
            [checked]="isSelected"
            [disabled]="disabled()"
            (change)="toggle(store)"
          />
          <app-store-icon class="size-4" [store]="store" />
          <span class="min-w-0 break-words">{{ storeName(store) }}</span>
          @if (states()?.[store]; as state) {
            <span
              class="ml-auto min-w-0 text-right text-xs font-normal break-words"
              [class]="state.isMissing ? 'text-warn' : 'text-muted'"
              >{{ state.text }}</span
            >
          }
        </label>
      }
    </div>
  `,
})
export class StorePicker {
  readonly selected = model.required<GameStore[]>();
  /** The login at each selected store. With them the stores are rows instead of boxes. */
  readonly states = input<Partial<Record<GameStore, StoreState>>>();
  readonly disabled = input(false);
  protected readonly t = t;
  /** The others stay as long as somebody still uses them. */
  protected readonly stores = linkedSignal<GameStore[], GameStore[]>({
    source: this.selected,
    computation: (selected, previous) =>
      ALL_STORES.filter((store) =>
        [...DEFAULT_STORES, ...selected, ...(previous?.value ?? [])].includes(store),
      ),
  });
  protected readonly storeName = storeName;

  protected toggle(store: GameStore): void {
    // Keep the order of the stores, so that comparing two selections is simple.
    const wanted = (id: GameStore) => this.selected().includes(id) !== (id === store);
    this.selected.set(ALL_STORES.filter(wanted));
  }
}
