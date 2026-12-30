import { NgTemplateOutlet } from '@angular/common';
import { Component, input, linkedSignal, model, TemplateRef } from '@angular/core';
import { t } from '../i18n/i18n';
import type { GameStore } from '../miner-types';
import { ALL_STORES, DEFAULT_STORES, storeName } from '../stores';
import { StoreIcon } from './store-icon';

@Component({
  selector: 'app-store-picker',
  imports: [NgTemplateOutlet, StoreIcon],
  host: { class: 'block' },
  template: `
    <div
      class="grid gap-2"
      [class]="options() ? '' : 'grid-cols-2'"
      role="group"
      [attr.aria-label]="t().games.stores"
    >
      @for (store of stores(); track store) {
        @let isSelected = selected().includes(store);
        <div
          class="rounded-md border transition-colors duration-150"
          [class]="isSelected ? 'border-brand bg-raised' : 'border-line hover:border-line-strong'"
        >
          <label
            class="flex min-h-10 cursor-pointer items-center gap-2 px-2.5 py-1.5 text-sm font-semibold"
          >
            <input
              type="checkbox"
              [checked]="isSelected"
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
          @if (isSelected && options(); as template) {
            <ng-container
              [ngTemplateOutlet]="template"
              [ngTemplateOutletContext]="{ $implicit: store }"
            />
          }
        </div>
      }
    </div>
  `,
})
export class StorePicker {
  readonly selected = model.required<GameStore[]>();
  /** What to show below a store's name. */
  readonly details = input<Partial<Record<GameStore, string>>>({});
  /** Shown below each selected store, which is its context. */
  readonly options = input<TemplateRef<{ $implicit: GameStore }>>();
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
