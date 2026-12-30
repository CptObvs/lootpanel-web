import { Component, computed, inject, linkedSignal, signal, untracked } from '@angular/core';
import { Button } from '../../shared/components/button';
import { CommunityTabs } from '../../shared/components/community-tabs';
import { ErrorView } from '../../shared/components/error-view';
import { Icon } from '../../shared/components/icon';
import { LoadingView } from '../../shared/components/loading-view';
import { PageHeader } from '../../shared/components/page-header';
import { Sprite } from '../../shared/components/sprite';
import { Duels } from '../../shared/duels';
import { t } from '../../shared/i18n/i18n';
import type { Duel } from '../../shared/instances.service';
import { ChallengeDialog } from './components/challenge.dialog';
import { DailyLock } from './components/daily-lock';
import { DuelRow } from './components/duel-row';

const SHOWN_FINISHED = 5;

/** Small games: against each other, and one a day for everyone. */
@Component({
  selector: 'app-games',
  imports: [
    Button,
    ChallengeDialog,
    CommunityTabs,
    DailyLock,
    DuelRow,
    ErrorView,
    Icon,
    LoadingView,
    PageHeader,
    Sprite,
  ],
  template: `
    <app-page-header class="mb-4" [title]="t().nav.community" />
    <app-community-tabs />
    <div class="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_21rem]">
      <section class="panel min-w-0 overflow-hidden">
        <div class="flex flex-wrap items-center justify-between gap-2 p-4">
          <h2 class="panel-title">{{ t().play.duels }}</h2>
          @if (duels.players().length > 0) {
            <app-button variant="secondary" (click)="challenges.set(true)"
              ><app-icon name="plus" />{{ t().play.challenge }}</app-button
            >
          }
        </div>
        @if (duels.loaded()) {
          @if (duels.error()) {
            <p class="px-4 pb-3 text-sm text-bad" role="alert">{{ duels.error() }}</p>
          }
          <ul class="divide-y divide-line border-t border-line">
            @for (duel of visible(); track duel.id) {
              <li>
                <app-duel-row
                  [duel]="duel"
                  [isOpen]="opened() === duel.id"
                  (toggled)="opened.set(opened() === duel.id ? '' : duel.id)"
                  (challenged)="show($event)"
                />
              </li>
            } @empty {
              <li class="flex items-center gap-3 p-4 text-sm text-muted">
                <app-sprite name="ghost" class="size-12" />
                {{ duels.players().length > 0 ? t().play.noDuels : t().play.nobodyHere }}
              </li>
            }
          </ul>
          @if (visible().length < duels.all().length) {
            <div class="border-t border-line p-3">
              <app-button variant="ghost" (click)="showsAll.set(true)">{{
                t().games.showAll(duels.all().length)
              }}</app-button>
            </div>
          }
          <p class="border-t border-line p-4 text-xs text-muted">{{ t().play.time }}</p>
        } @else if (duels.error()) {
          <app-error-view class="block p-4 pt-0" [message]="duels.error()" />
        } @else {
          <app-loading-view />
        }
      </section>
      <app-daily-lock />
    </div>
    @if (challenges()) {
      <app-challenge-dialog
        [players]="duels.players()"
        (challenged)="show($event)"
        (close)="challenges.set(false)"
      />
    }
  `,
})
export class GamesComponent {
  protected readonly t = t;
  protected readonly duels = inject(Duels);
  protected readonly challenges = signal(false);
  protected readonly showsAll = signal(false);
  /** The first one that waits for the user, until they open another one. */
  protected readonly opened = linkedSignal<boolean, string>({
    source: this.duels.loaded,
    computation: () => untracked(this.duels.all).find(({ my_turn }) => my_turn)?.id ?? '',
  });
  protected readonly visible = computed(() => {
    const all = this.duels.all();
    if (this.showsAll()) return all;
    const open = all.filter(({ status }) => status === 'open').length;
    // The open one may have just finished.
    return all.filter(({ id }, index) => index < open + SHOWN_FINISHED || id === this.opened());
  });

  protected show(duel: Duel): void {
    this.duels.replace(duel);
    this.duels.reload();
    this.opened.set(duel.id);
  }
}
