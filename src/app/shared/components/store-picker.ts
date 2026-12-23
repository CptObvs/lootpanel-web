import { Component, input, model } from '@angular/core';
import { t } from '../i18n/i18n';
import type { GameStore } from '../miner-types';
import { ALL_STORES, storeName } from '../stores';
import { StoreIcon } from './store-icon';

@Component({
  selector: 'app-store-picker',
  imports: [StoreIcon],
  host: { class: 'block' },
  template: `
    <div
      class="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2"
      role="group"
      [attr.aria-label]="t().games.stores"
    >
      @for (store of stores; track store) {
        <label
          class="flex cursor-pointer min-h-10 items-center gap-2 rounded-md border border-line px-2.5 py-1.5 text-left text-sm font-semibold transition-colors duration-150 hover:border-line-strong has-checked:border-brand has-checked:bg-raised"
        >
          <input
            type="checkbox"
            [checked]="selected().includes(store)"
            [disabled]="disabled()"
            (change)="toggle(store)"
          />
          <app-store-icon class="size-4" [store]="store" />
          <span class="min-w-0 break-words">
            {{ storeName(store) }}
            @if (details()[store]; as detail) {
              <span class="block text-xs font-normal text-muted">{{ detail }}</span>
            }
          </span>
        </label>
      }
    </div>
  `,
})
export class StorePicker {
  readonly selected = model.required<GameStore[]>();
  /** What to show below a store's name. */
  readonly details = input<Partial<Record<GameStore, string>>>({});
  readonly disabled = input(false);
  protected readonly t = t;
  protected readonly stores = ALL_STORES;
  protected readonly storeName = storeName;

  protected toggle(store: GameStore): void {
    // Keep the order of the stores, so that comparing two selections is simple.
    const wanted = (id: GameStore) => this.selected().includes(id) !== (id === store);
    this.selected.set(ALL_STORES.filter(wanted));
  }
}
