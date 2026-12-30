import { Component, computed, inject, input, signal } from '@angular/core';
import { injectNow } from '../clock';
import { formatDateTime } from '../dates';
import { epicState } from '../epic-claims';
import { EpicService } from '../epic.service';
import { t } from '../i18n/i18n';
import { InstanceList } from '../instance-list';
import { lastingResource } from '../lasting-resource';
import { trackLoading } from '../loading';
import type { Instance } from '../miner-types';
import { pollWhileVisible } from '../polling';
import { ToastService } from '../toast.service';
import { ConfirmDialog } from './confirm-dialog';
import { EpicLogin } from './epic-login';
import { Icon } from './icon';
import { StoreIcon } from './store-icon';

const REFRESH_MS = 30 * 60_000;
const ACCOUNT_REFRESH_MS = 60_000;
/** The games for which the user has opened Epic's checkout. */
const STORAGE_KEY = 'epic-opened';

/**
 * What Epic gives away now. LootPanel claims it for a connected account. Everyone else gets a link
 * for their own browser.
 */
@Component({
  selector: 'app-epic-offers',
  imports: [ConfirmDialog, EpicLogin, Icon, StoreIcon],
  host: { class: 'block empty:hidden' },
  template: `
    @if (isVisible()) {
      <section class="panel" aria-label="Epic Games">
        <div class="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3">
          <app-store-icon class="size-6 shrink-0" store="epic" />
          <div class="min-w-0 flex-1 basis-56">
            @if (shown()) {
              <p class="font-semibold break-words">{{ titles() }}</p>
              <p class="text-xs text-muted">{{ t().epic.freeUntil(end()) }}</p>
            } @else {
              <p class="font-semibold">
                {{ offers.value() ? t().epic.nothing : offers.error() || 'Epic Games' }}
              </p>
            }
            @if (next(); as games) {
              <p class="text-xs break-words text-muted">{{ games }}</p>
            }
          </div>
          @if (state(); as state) {
            @if (state === 'login') {
              <button type="button" class="button button-primary" (click)="isConnecting.set(true)">
                {{ t().epic.loginAgain }}
              </button>
            } @else if (state !== 'yours' && shown()) {
              <p
                class="text-sm font-semibold"
                [class]="state === 'done' ? 'text-good' : 'text-muted'"
              >
                {{ t().epic.states[state] }}
              </p>
            }
          } @else {
            <button type="button" class="button button-secondary" (click)="isConnecting.set(true)">
              {{ t().epic.automatic }}
            </button>
          }
          @if (needsLink() && shown(); as offers) {
            <a
              [href]="offers.claim_url"
              target="_blank"
              rel="noopener"
              class="button"
              [class]="state() === 'yours' ? 'button-primary' : 'button-ghost'"
              (click)="remember()"
              ><app-icon name="external" />{{ t().epic.claim }}</a
            >
          }
        </div>
        @if (account.value(); as account) {
          @if (account.name) {
            <div
              class="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line px-4 py-2 text-xs text-muted"
            >
              <p class="min-w-0 flex-1 basis-56 break-words">
                {{ t().epic.notes[state()!](account.name) }}
              </p>
              @if (doubled(); as bot) {
                <button type="button" class="link" (click)="takeOver(bot)">
                  {{ t().epic.takeOver }}
                </button>
              }
              @if (account.signed_in) {
                <button type="button" class="link" [disabled]="busy()" (click)="check()">
                  {{ t().epic.check }}
                </button>
              }
              <button type="button" class="link" (click)="isLeaving.set(true)">
                {{ t().epic.disconnect }}
              </button>
            </div>
          }
        }
      </section>
    }
    @if (isConnecting()) {
      <app-epic-login (connected)="account.set($event)" (close)="isConnecting.set(false)" />
    }
    @if (isLeaving()) {
      <app-confirm-dialog
        [title]="t().epic.disconnectTitle"
        [message]="t().epic.disconnectText"
        [action]="t().epic.disconnect"
        (confirmed)="disconnect()"
        (close)="isLeaving.set(false)"
      />
    }
  `,
})
export class EpicOffers {
  protected readonly t = t;
  private readonly service = inject(EpicService);
  private readonly bots = inject(InstanceList);
  private readonly toast = inject(ToastService);
  /** Without an account, show nothing once the user has opened the checkout. */
  readonly onlyNew = input(false);

  protected readonly offers = lastingResource({ loader: () => this.service.games() });
  protected readonly account = lastingResource({ loader: () => this.service.account() });
  protected readonly isConnecting = signal(false);
  protected readonly isLeaving = signal(false);
  protected readonly busy = signal(false);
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
    if (!offers?.claim_url) return null;
    // The link contains all games, so it only works as long as each of them is free.
    const isOver = offers.games.some(({ ends_at }) => Date.parse(ends_at) <= this.now());
    return isOver ? null : offers;
  });

  /** Null without a connected account. */
  protected readonly state = computed(() => {
    const account = this.account.value();
    return account?.name ? epicState(account, this.offers.value()?.games ?? []) : null;
  });
  protected readonly needsLink = computed(() => !this.state() || this.state() === 'yours');
  protected readonly isVisible = computed(() => {
    // Not before it is known whether an account is connected, so that nothing jumps.
    if (!this.account.value() && !this.account.error()) return false;
    const offers = this.shown();
    return !!this.state() || (!!offers && !(this.onlyNew() && this.opened() === offers.claim_url));
  });
  /** A bot that tries the same in a browser, where Epic asks for captchas. */
  protected readonly doubled = computed(() =>
    this.bots.own().find(({ stores }) => stores.length > 1 && stores.includes('epic')),
  );

  constructor() {
    pollWhileVisible(this.offers, REFRESH_MS);
    pollWhileVisible(this.account, ACCOUNT_REFRESH_MS);
  }

  protected check(): void {
    trackLoading(this.busy, this.service.check()).then(
      () => this.toast.show(t().epic.checking, 'success'),
      (error: Error) => this.toast.showError(error),
    );
  }

  protected disconnect(): void {
    this.service.disconnect().then(
      () => {
        this.isLeaving.set(false);
        this.account.reload();
      },
      (error: Error) => {
        this.isLeaving.set(false);
        this.toast.showError(error);
      },
    );
  }

  protected takeOver({ id, stores }: Instance): void {
    this.bots.update(id, { stores: stores.filter((store) => store !== 'epic') });
  }

  protected remember(): void {
    const url = this.offers.value()?.claim_url ?? '';
    localStorage.setItem(STORAGE_KEY, url);
    this.opened.set(url);
  }
}
