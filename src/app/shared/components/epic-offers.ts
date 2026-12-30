import { Component, computed, inject, input, signal } from '@angular/core';
import { injectNow } from '../clock';
import { formatDateTime } from '../dates';
import { t } from '../i18n/i18n';
import { InstancesService } from '../instances.service';
import { lastingResource } from '../lasting-resource';
import { pollWhileVisible } from '../polling';
import { Icon } from './icon';
import { StoreIcon } from './store-icon';

const REFRESH_MS = 30 * 60_000;
/** The games for which the user has opened Epic's checkout. */
const STORAGE_KEY = 'epic-opened';

/** What Epic gives away now, with a link to claim it in the user's own browser: bots get captchas there. */
@Component({
  selector: 'app-epic-offers',
  imports: [Icon, StoreIcon],
  host: { class: 'block empty:hidden' },
  template: `
    @if (shown(); as offers) {
      <div class="panel flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3">
        <app-store-icon class="size-6 shrink-0" store="epic" />
        <div class="min-w-0 flex-1 basis-56">
          <p class="font-semibold break-words">{{ titles() }}</p>
          <p class="text-xs text-muted">{{ t().epic.freeUntil(end()) }}</p>
          @if (next(); as games) {
            <p class="text-xs break-words text-muted">{{ games }}</p>
          }
        </div>
        <a
          [href]="offers.claim_url"
          target="_blank"
          rel="noopener"
          class="button button-secondary"
          (click)="remember()"
          ><app-icon name="external" />{{ t().epic.claim }}</a
        >
      </div>
    }
  `,
})
export class EpicOffers {
  protected readonly t = t;
  private readonly service = inject(InstancesService);
  /** Show nothing once the user has opened the checkout. */
  readonly onlyNew = input(false);

  private readonly offers = lastingResource({ loader: () => this.service.epicGames() });
  private readonly now = injectNow();
  private readonly opened = signal(localStorage.getItem(STORAGE_KEY));
  protected readonly titles = computed(() =>
    (this.offers.value()?.games ?? []).map(({ title }) => title).join(', '),
  );
  /** All of them are free until then. */
  protected readonly end = computed(() => {
    const ends = (this.offers.value()?.games ?? []).map(({ ends_at }) => ends_at).sort();
    return ends.length > 0 ? formatDateTime(ends[0]) : '';
  });
  protected readonly next = computed(() => {
    const games = this.offers.value()?.next ?? [];
    if (games.length === 0 || Date.parse(games[0].starts_at) <= this.now()) return '';
    const titles = games.map(({ title }) => title).join(', ');
    return t().epic.next(titles, formatDateTime(games[0].starts_at));
  });
  protected readonly shown = computed(() => {
    const offers = this.offers.value();
    if (!offers?.claim_url || (this.onlyNew() && this.opened() === offers.claim_url)) return null;
    // The link contains all games, so it only works as long as each of them is free.
    const isOver = offers.games.some(({ ends_at }) => Date.parse(ends_at) <= this.now());
    return isOver ? null : offers;
  });

  constructor() {
    pollWhileVisible(this.offers, REFRESH_MS);
  }

  protected remember(): void {
    const url = this.offers.value()?.claim_url ?? '';
    localStorage.setItem(STORAGE_KEY, url);
    this.opened.set(url);
  }
}
