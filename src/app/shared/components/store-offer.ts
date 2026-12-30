import { Component, computed, inject, input, output, signal } from '@angular/core';
import { injectNow } from '../clock';
import { formatAgo, formatDate, formatDateTime } from '../dates';
import { t, translateServerMessage } from '../i18n/i18n';
import { InstanceList } from '../instance-list';
import { trackLoading } from '../loading';
import type { FreeGame, Instance } from '../miner-types';
import { claimState } from '../store-claims';
import { storeName } from '../stores';
import { type OwnStore, type StoreOptions, StoresService } from '../stores.service';
import { ToastService } from '../toast.service';
import { ConfirmDialog } from './confirm-dialog';
import { Icon } from './icon';
import { StoreAccountLogin } from './store-account-login';
import { StoreIcon } from './store-icon';
import { SwitchRow } from './switch-row';

const MAX_GAMES = 5;

/**
 * What a store gives away now. LootPanel claims it for a connected account. Everyone else gets a
 * link for their own browser.
 */
@Component({
  selector: 'app-store-offer',
  imports: [ConfirmDialog, Icon, StoreAccountLogin, StoreIcon, SwitchRow],
  host: { class: 'block' },
  template: `
    <div class="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
      <app-store-icon class="size-6 shrink-0" [store]="item().store" />
      <div class="min-w-0 flex-1 basis-56">
        <p class="font-semibold break-words">
          @if (!item().offers) {
            {{ t().stores.silent(name()) }}
          } @else {
            {{ titles() || t().stores.nothing(name()) }}
          }
        </p>
        <p class="text-xs break-words text-muted">
          @if (titles()) {
            {{ t().stores.freeUntil(name(), end()) }}
          }
          @if (next(); as next) {
            <span class="block">{{ next }}</span>
          }
        </p>
      </div>
      @if (state(); as state) {
        @if (state === 'login') {
          <button type="button" class="button button-primary" (click)="isConnecting.set(true)">
            {{ t().stores.loginAgain }}
          </button>
        } @else if (state !== 'yours' && titles()) {
          <p class="text-sm font-semibold" [class]="state === 'done' ? 'text-good' : 'text-muted'">
            {{ t().stores.states[state] }}
          </p>
        }
      }
      @if ((!state() || state() === 'yours') && titles()) {
        <a
          [href]="item().offers!.claim_url"
          target="_blank"
          rel="noopener"
          class="button"
          [class]="state() ? 'button-primary' : 'button-ghost'"
          ><app-icon name="external" />{{ t().stores.claim }}</a
        >
      }
      @if (!state()) {
        <button type="button" class="button button-secondary" (click)="isConnecting.set(true)">
          {{ t().stores.automatic }}
        </button>
      }
    </div>
    @if (item().account; as account) {
      <details class="group" #details (toggle)="isOpen.set(details.open)">
        <summary
          class="flex min-h-9 cursor-pointer list-none items-center gap-2 px-4 pb-2 text-xs text-muted hover:text-ink [&::-webkit-details-marker]:hidden"
        >
          <app-icon
            name="chevron-right"
            class="size-4 shrink-0 transition-transform duration-150 group-open:rotate-90"
          />
          <span class="min-w-0 break-words">{{ note() }}</span>
        </summary>
        @if (isOpen()) {
          <div class="max-w-xl space-y-4 px-4 pt-1 pb-4 sm:pl-14">
            @if (item().store === 'epic') {
              <div class="space-y-3">
                @for (option of options; track option) {
                  <app-switch-row
                    [text]="t().stores.options[option]"
                    [value]="account.options[option]"
                    [disabled]="busy()"
                    (changed)="setOption(option, $event)"
                  />
                }
              </div>
            }
            @if (account.games.length > 0) {
              <ul class="space-y-1.5 text-sm">
                @for (game of account.games.slice(0, maxGames); track game.title) {
                  <li class="flex flex-wrap items-baseline justify-between gap-x-4">
                    <span class="min-w-0 break-words">{{ game.title }}</span>
                    <span
                      class="text-xs"
                      [class]="game.state === 'open' ? 'text-warn' : 'text-muted'"
                      >{{ result(game) }}</span
                    >
                  </li>
                }
              </ul>
            }
            <div class="flex flex-wrap gap-x-5 gap-y-2 text-xs">
              @if (account.signed_in) {
                <button type="button" class="link" [disabled]="busy()" (click)="check()">
                  {{ t().stores.check }}
                </button>
              }
              @if (doubled(); as bot) {
                <button type="button" class="link" (click)="takeOver(bot)">
                  {{ t().stores.takeOver(name()) }}
                </button>
              }
              <button type="button" class="link" (click)="isLeaving.set(true)">
                {{ t().stores.disconnect }}
              </button>
            </div>
          </div>
        }
      </details>
    }
    @if (isConnecting()) {
      <app-store-account-login
        [store]="item().store"
        (connected)="changed.emit()"
        (close)="isConnecting.set(false)"
      />
    }
    @if (isLeaving()) {
      <app-confirm-dialog
        [title]="t().stores.disconnectTitle(name())"
        [message]="t().stores.disconnectText"
        [action]="t().stores.disconnect"
        (confirmed)="disconnect()"
        (close)="isLeaving.set(false)"
      />
    }
  `,
})
export class StoreOffer {
  protected readonly t = t;
  protected readonly maxGames = MAX_GAMES;
  protected readonly options = ['mobile', 'discounts'] as const;
  private readonly service = inject(StoresService);
  private readonly bots = inject(InstanceList);
  private readonly toast = inject(ToastService);
  readonly item = input.required<OwnStore>();
  /** The stores have to be loaded again. */
  readonly changed = output();

  protected readonly isConnecting = signal(false);
  protected readonly isLeaving = signal(false);
  protected readonly isOpen = signal(false);
  protected readonly busy = signal(false);
  private readonly now = injectNow();
  protected readonly name = computed(() => storeName(this.item().store));
  /** The link contains all games, so it only works as long as each of them is free. */
  private readonly games = computed(() => {
    const games = this.item().offers?.games ?? [];
    return games.some(({ ends_at }) => Date.parse(ends_at) <= this.now()) ? [] : games;
  });
  protected readonly titles = computed(() =>
    this.games()
      .map(({ title }) => title)
      .join(', '),
  );
  /** All of them are free until then. */
  protected readonly end = computed(() =>
    formatDateTime(
      this.games()
        .map(({ ends_at }) => ends_at)
        .sort()[0],
    ),
  );
  protected readonly next = computed(() => {
    const games = this.item().offers?.next ?? [];
    if (games.length === 0 || Date.parse(games[0].starts_at) <= this.now()) return '';
    const titles = games.map(({ title }) => title).join(', ');
    return t().stores.next(titles, formatDateTime(games[0].starts_at));
  });

  /** Null without a connected account. */
  protected readonly state = computed(() => {
    const account = this.item().account;
    return account ? claimState(account, this.games()) : null;
  });
  protected readonly note = computed(() => {
    const { name, last_checked_at } = this.item().account!;
    const state = this.state();
    if (state === 'login') return t().stores.ended(this.name());
    if (state === 'yours') return t().stores.yours(this.name());
    const checked = last_checked_at && (formatAgo(last_checked_at, this.now()) ?? t().stores.now);
    return checked ? t().stores.running(name, checked) : t().stores.starting(name);
  });
  /** A bot that tries the same in a browser, where the store asks for captchas. */
  protected readonly doubled = computed(() =>
    this.bots.own().find(({ stores }) => stores.length > 1 && stores.includes(this.item().store)),
  );

  protected result({ state, detail, time }: FreeGame): string {
    if (state !== 'open') return `${t().games[state]}, ${formatDate(time!)}`;
    return detail ? translateServerMessage(detail) : t().games.open;
  }

  protected setOption(option: keyof StoreOptions, value: boolean): void {
    const options = { ...this.item().account!.options, [option]: value };
    this.run(this.service.setOptions(this.item().store, options));
  }

  protected check(): void {
    this.run(this.service.check(this.item().store), t().stores.checking);
  }

  protected disconnect(): void {
    this.isLeaving.set(false);
    this.run(this.service.disconnect(this.item().store));
  }

  protected takeOver({ id, stores }: Instance): void {
    this.bots.update(id, { stores: stores.filter((store) => store !== this.item().store) });
  }

  private run(action: Promise<unknown>, message?: string): void {
    trackLoading(this.busy, action)
      .then(() => {
        if (message) this.toast.show(message, 'success');
      }, this.toast.showError)
      // Also after an error, so that a switch shows what is true.
      .finally(() => this.changed.emit());
  }
}
