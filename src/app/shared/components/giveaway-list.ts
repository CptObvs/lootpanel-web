import { Component, computed, inject, signal } from '@angular/core';
import { t } from '../i18n/i18n';
import { InstancesService } from '../instances.service';
import { lastingResource } from '../lasting-resource';
import { formatDay } from '../periods';
import { pollWhileVisible } from '../polling';
import { Button } from './button';
import { FoldedPanel } from './folded-panel';
import { Icon } from './icon';

const REFRESH_MS = 30 * 60_000;
const INITIAL_COUNT = 10;

/** What all stores give away now, for everyone without a bot for it. Hidden while nobody knows. */
@Component({
  selector: 'app-giveaway-list',
  imports: [Button, FoldedPanel, Icon],
  host: { class: 'block empty:hidden' },
  template: `
    @if (all().length > 0) {
      <app-folded-panel [title]="t().giveaways.title" [note]="all().length">
        <ul class="divide-y divide-line border-t border-line">
          @for (game of visible(); track game.url) {
            <li>
              <a
                [href]="game.url"
                target="_blank"
                rel="noopener"
                class="flex min-h-11 items-center gap-3 px-4 py-2.5 hover:bg-raised"
              >
                <span class="min-w-0 flex-1">
                  <span class="block font-medium break-words">{{ game.title }}</span>
                  <span class="block text-xs text-muted">{{ game.platforms.join(', ') }}</span>
                </span>
                <span class="shrink-0 text-right text-xs text-muted tabular-nums">
                  @if (game.worth) {
                    <s class="block">{{ game.worth }}</s>
                  }
                  @if (game.ends_on) {
                    <span class="block">{{ t().giveaways.until(formatDay(game.ends_on)) }}</span>
                  }
                </span>
                <app-icon name="external" class="shrink-0 text-muted" />
              </a>
            </li>
          }
        </ul>
        <div class="flex flex-wrap items-center gap-3 border-t border-line p-4">
          @if (visible().length < all().length) {
            <app-button variant="secondary" (click)="showsAll.set(true)">{{
              t().games.showAll(all().length)
            }}</app-button>
          }
          <!-- GamerPower asks for this link. -->
          <p class="ml-auto text-xs text-muted">
            {{ t().giveaways.source }}
            <a class="link" href="https://www.gamerpower.com" target="_blank" rel="noopener"
              >GamerPower.com</a
            >
          </p>
        </div>
      </app-folded-panel>
    }
  `,
})
export class GiveawayList {
  protected readonly t = t;
  protected readonly formatDay = formatDay;
  private readonly service = inject(InstancesService);
  private readonly games = lastingResource({ loader: () => this.service.giveaways() });
  protected readonly all = computed(() => this.games.value() ?? []);
  protected readonly showsAll = signal(false);
  protected readonly visible = computed(() =>
    this.showsAll() ? this.all() : this.all().slice(0, INITIAL_COUNT),
  );

  constructor() {
    pollWhileVisible(this.games, REFRESH_MS);
  }
}
