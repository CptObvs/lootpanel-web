import { Component, computed, inject, signal } from '@angular/core';
import { summarize } from '../../shared/attention';
import { BotOffer } from '../../shared/components/bot-offer';
import { ErrorView } from '../../shared/components/error-view';
import { GameCharts } from '../../shared/components/game-charts';
import { GameList } from '../../shared/components/game-list';
import { InstanceCard } from '../../shared/components/instance-card';
import { LoadingView } from '../../shared/components/loading-view';
import { PageHeader } from '../../shared/components/page-header';
import { StorePicker } from '../../shared/components/store-picker';
import { injectFreeGames } from '../../shared/results';
import { t } from '../../shared/i18n/i18n';
import { InstanceList } from '../../shared/instance-list';
import { botTypeInfo, type GameStore, typesOf } from '../../shared/miner-types';
import { DEFAULT_STORES } from '../../shared/stores';

@Component({
  selector: 'app-games-claimer',
  imports: [
    BotOffer,
    ErrorView,
    GameCharts,
    GameList,
    InstanceCard,
    LoadingView,
    PageHeader,
    StorePicker,
  ],
  template: `
    <app-page-header [title]="t().games.title" [description]="description()" />

    @if (list.loading()) {
      <app-loading-view />
    } @else if (list.error()) {
      <app-error-view [message]="list.error()" />
    } @else {
      @if (list.createError() || list.limitReached(); as problem) {
        <p class="mb-3 text-sm text-warn" role="status">{{ problem }}</p>
      }
      <div class="grid gap-5 lg:grid-cols-2 2xl:grid-cols-3">
        @for (claimer of claimers(); track claimer.id) {
          <app-instance-card [instance]="claimer" />
        }
        @if (claimers().length === 0) {
          <app-bot-offer
            [type]="type"
            [loading]="list.creating()"
            [disabled]="!!list.limitReached() || stores().length === 0"
            (chosen)="create()"
          >
            <app-store-picker [(selected)]="stores" />
          </app-bot-offer>
        }
      </div>

      @if (claimers().length > 0) {
        <section class="mt-8">
          @if (loot.games().length > 0) {
            <app-game-charts class="mb-6" [games]="loot.games()" />
          }
          <app-game-list [games]="loot.games()" [error]="loot.error()" (changed)="loot.reload()" />
        </section>
      }
    }
  `,
})
export class GamesClaimerComponent {
  protected readonly list = inject(InstanceList);
  protected readonly t = t;

  protected readonly type = typesOf('/games-claimer')[0];
  protected readonly stores = signal<GameStore[]>(DEFAULT_STORES);
  protected readonly claimers = computed(() =>
    this.list.own().filter(({ miner_type }) => botTypeInfo(miner_type).page === '/games-claimer'),
  );
  protected readonly description = computed(() =>
    this.claimers().length > 0 ? summarize(this.claimers()) : t().games.subtitle,
  );
  protected readonly loot = injectFreeGames(computed(() => this.claimers().map(({ id }) => id)));

  protected create(): void {
    this.list.create({ miner_type: this.type, stores: this.stores() });
  }
}
