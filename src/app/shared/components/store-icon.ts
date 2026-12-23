import { Component, computed, input } from '@angular/core';
import type { GameStore } from '../miner-types';
import { storeStyle } from '../stores';

/** The logo of a store in the colour of the text, as big as its class says. The name stands next to it or in the label. */
@Component({
  selector: 'app-store-icon',
  host: { class: 'block shrink-0', 'aria-hidden': 'true' },
  template: `
    <svg class="size-full" viewBox="0 0 24 24" fill="currentColor">
      @if (style().logo; as logo) {
        <path [attr.d]="logo" />
      } @else {
        <rect x="1" y="1" width="22" height="22" rx="5" fill-opacity="0.2" />
        <text x="12" y="17" text-anchor="middle" font-size="14" font-weight="800">
          {{ initials() }}
        </text>
      }
    </svg>
  `,
})
export class StoreIcon {
  readonly store = input.required<GameStore>();
  protected readonly style = computed(() => storeStyle(this.store()));
  /** E.g. IG for IndieGala. */
  protected readonly initials = computed(() => this.style().name.replace(/[^A-Z]/g, ''));
}
