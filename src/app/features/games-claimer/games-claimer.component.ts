import { Component, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';
import { summarize } from '../../shared/attention';
import { BotOffer } from '../../shared/components/bot-offer';
import { ErrorView } from '../../shared/components/error-view';
import { GameFigures } from '../../shared/components/game-figures';
import { GameList } from '../../shared/components/game-list';
import { InstanceCard } from '../../shared/components/instance-card';
import { LoadingView } from '../../shared/components/loading-view';
import { PageHeader } from '../../shared/components/page-header';
import { StorePicker } from '../../shared/components/store-picker';
import { injectFreeGames } from '../../shared/results';
import { t } from '../../shared/i18n/i18n';
import { InstanceList } from '../../shared/instance-list';
import { botTypeInfo, type GameStore, type Instance, typesOf } from '../../shared/miner-types';
import { DEFAULT_STORES } from '../../shared/stores';

@Component({
  selector: 'app-games-claimer',
  imports: [
    BotOffer,
    ErrorView,
    GameFigures,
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
        @if (own().length === 0) {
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

      @if (own().length > 0) {
        <section class="mt-8">
          <h2 class="panel-title mb-3">{{ t().games.loot }}</h2>
          @if (loot.games().length > 0) {
            <app-game-figures class="mb-5" [games]="loot.games()" />
          }
          <app-game-list [games]="loot.games()" [error]="loot.error()" (changed)="loot.reload()" />
        </section>
      }
    }
  `,
})
export class GamesClaimerComponent {
  private readonly user = inject(AuthService).currentUser;
  protected readonly list = inject(InstanceList);
  protected readonly t = t;

  protected readonly type = typesOf('/games-claimer')[0];
  protected readonly stores = signal<GameStore[]>(DEFAULT_STORES);
  private readonly isOwn = (instance: Instance) => instance.user_id === this.user()?.id;
  /** The user's own first. Admins see those of others, too. */
  protected readonly claimers = computed(() =>
    this.list
      .instances()
      .filter(({ miner_type }) => botTypeInfo(miner_type).page === '/games-claimer')
      .sort((a, b) => Number(this.isOwn(b)) - Number(this.isOwn(a))),
  );
  protected readonly own = computed(() => this.claimers().filter(this.isOwn));
  protected readonly description = computed(() =>
    this.claimers().length > 0 ? summarize(this.claimers()) : t().games.subtitle,
  );
  protected readonly loot = injectFreeGames(computed(() => this.own().map(({ id }) => id)));

  protected create(): void {
    this.list.create({ miner_type: this.type, stores: this.stores() });
  }
}
