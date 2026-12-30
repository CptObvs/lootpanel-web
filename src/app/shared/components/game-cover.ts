import { Component, computed, input, linkedSignal } from '@angular/core';
import { API_BASE_URL } from '../../api/config';
import type { FreeGame } from '../miner-types';
import { storeStyle } from '../stores';
import { StoreIcon } from './store-icon';

/** The picture of a game, or the logo of its store as long as there is none. */
@Component({
  selector: 'app-game-cover',
  imports: [StoreIcon],
  host: { '[class]': '"cover tint-" + tint()' },
  template: `
    <app-store-icon class="absolute inset-x-0 inset-y-[30%] text-ink/70" [store]="game().store" />
    @if (src(); as src) {
      <img
        [src]="src"
        alt=""
        width="460"
        height="215"
        loading="lazy"
        class="absolute size-full object-cover"
        (error)="failed.set(true)"
      />
    }
  `,
})
export class GameCover {
  readonly game = input.required<Pick<FreeGame, 'store' | 'cover_url'>>();
  protected readonly tint = computed(() => storeStyle(this.game().store).tint);
  private readonly url = computed(() => this.game().cover_url);
  protected readonly failed = linkedSignal({ source: this.url, computation: () => false });
  protected readonly src = computed(() => {
    const url = this.url();
    return url && !this.failed() ? API_BASE_URL + url : null;
  });
}
