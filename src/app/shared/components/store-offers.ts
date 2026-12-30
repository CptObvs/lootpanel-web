import { Component, computed, inject, input } from '@angular/core';
import { t } from '../i18n/i18n';
import { lastingResource } from '../lasting-resource';
import type { GameStore } from '../miner-types';
import { pollWhileVisible } from '../polling';
import { StoresService } from '../stores.service';
import { StoreOffer } from './store-offer';

const REFRESH_MS = 60_000;

/** The free games of the stores where LootPanel claims without a bot, one line for each store. */
@Component({
  selector: 'app-store-offers',
  imports: [StoreOffer],
  host: { class: 'block' },
  template: `
    @if (shown(); as stores) {
      <section
        class="panel divide-y divide-line overflow-hidden"
        [attr.aria-label]="t().stores.title"
      >
        @for (item of stores; track item.store) {
          <app-store-offer [item]="item" (changed)="all.reload()" />
        }
      </section>
    }
  `,
})
export class StoreOffers {
  protected readonly t = t;
  private readonly service = inject(StoresService);
  /** Where only one of them matters. */
  readonly only = input<GameStore>();
  protected readonly all = lastingResource({ loader: () => this.service.all() });
  protected readonly shown = computed(() =>
    this.all.value()?.filter(({ store }) => !this.only() || store === this.only()),
  );

  constructor() {
    pollWhileVisible(this.all, REFRESH_MS);
  }
}
