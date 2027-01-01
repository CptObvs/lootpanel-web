import {
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ApiError } from '../../api/request';
import { t } from '../i18n/i18n';
import { lastingResource } from '../lasting-resource';
import { trackLoading } from '../loading';
import type { GameStore } from '../miner-types';
import { pollWhileVisible } from '../polling';
import { storeName } from '../stores';
import { StoresService } from '../stores.service';
import { Button } from './button';
import { Icon } from './icon';
import { LoadingSpinner } from './loading-spinner';
import { Modal } from './modal';
import { QrCode } from './qr-code';

const ASK_MS = 3_000;

/**
 * Connects an account to a games bot. The user logs in on the store's own page. Where the store does not tell
 * LootPanel about it, the user brings back the last address.
 */
@Component({
  selector: 'app-store-account-login',
  imports: [Button, Icon, LoadingSpinner, Modal, QrCode],
  template: `
    <dialog #dialog appModal aria-labelledby="store-login-title" (close)="close.emit()">
      <form
        class="space-y-4"
        (submit)="$event.preventDefault(); connect(address()?.nativeElement.value)"
      >
        <div>
          <h2 id="store-login-title" class="panel-title">{{ text().title(name()) }}</h2>
          <p class="text-muted">{{ text().text }}</p>
        </div>
        <label class="flex cursor-pointer items-start gap-3 text-sm">
          <input
            #box
            type="checkbox"
            required
            class="mt-0.5 size-5 shrink-0 accent-brand"
            (change)="accept(box.checked)"
          />
          {{ text().risk(name()) }}
        </label>
        @if (target(); as target) {
          @if (target.redirect; as redirect) {
            <ol class="list-decimal space-y-4 pl-5">
              <li>
                <p>{{ text().open(name()) }}</p>
                <a
                  [href]="target.url"
                  target="_blank"
                  rel="noopener"
                  class="button button-secondary mt-2"
                  ><app-icon name="external" />{{ text().openAction(name()) }}</a
                >
              </li>
              <li>
                <label for="store-address">{{ text().copy }}</label>
                <input
                  #address
                  id="store-address"
                  class="field mt-2 font-mono"
                  required
                  autocomplete="off"
                  spellcheck="false"
                  [placeholder]="redirect"
                  (input)="paste(address.value, redirect)"
                />
              </li>
            </ol>
          } @else if (store() === 'steam') {
            <div class="flex flex-wrap items-center gap-4">
              <app-qr-code
                class="size-32 shrink-0"
                [value]="url() || target.url"
                [label]="t().steam.qrCode"
              />
              <div class="min-w-0 flex-1 basis-40 space-y-3">
                <p>{{ text().steam }}</p>
                <a
                  [href]="url() || target.url"
                  target="_blank"
                  rel="noopener"
                  class="link hidden pointer-coarse:inline-block"
                  >{{ t().steam.onThisPhone }}</a
                >
                <p class="flex items-center gap-2 text-sm text-muted" role="status">
                  <app-loading-spinner />{{ text().waiting }}
                </p>
              </div>
            </div>
          } @else {
            <div class="space-y-3">
              <p>
                {{ text().confirm(name()) }}
                @if (store() === 'epic') {
                  {{ text().epic }}
                }
              </p>
              <a
                [href]="target.url"
                target="_blank"
                rel="noopener"
                class="button"
                [class]="isOpened() ? 'button-secondary' : 'button-primary'"
                (click)="isOpened.set(true); error.set('')"
                ><app-icon name="external" />{{ text().openAction(name()) }}</a
              >
              <p class="flex items-center gap-2 text-sm text-muted" role="status">
                @if (isOpened()) {
                  <app-loading-spinner />{{ text().waiting }}
                }
              </p>
            </div>
          }
        } @else {
          <app-button [disabled]="true" [loading]="login.isLoading()">{{
            text().openAction(name())
          }}</app-button>
        }
        @if (store() === 'gog') {
          <p class="text-xs text-muted">{{ text().gog }}</p>
        }
        @if (login.error() || error(); as message) {
          <p class="text-bad" role="alert">{{ message }}</p>
        }
        <div class="flex justify-end gap-2">
          <app-button variant="secondary" (click)="dialog.close()">{{
            t().common.cancel
          }}</app-button>
          @if (target()?.redirect) {
            <app-button type="submit" [loading]="busy()">{{ text().connect }}</app-button>
          }
        </div>
      </form>
    </dialog>
  `,
})
export class StoreAccountLogin {
  protected readonly t = t;
  protected readonly text = computed(() => t().stores.login);
  private readonly stores = inject(StoresService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  protected readonly address = viewChild<ElementRef<HTMLInputElement>>('address');
  readonly instanceId = input.required<string>();
  readonly store = input.required<GameStore>();
  readonly connected = output();
  readonly close = output();
  protected readonly login = lastingResource({
    // Only now, because the login does not wait for long.
    params: () => (this.isAccepted() ? this.store() : undefined),
    loader: ({ params }) => this.stores.startLogin(this.instanceId(), params),
  });
  /** Not the old one, which is used up, while there is a new one coming. */
  protected readonly target = computed(() =>
    this.isAccepted() && !this.login.isLoading() && !this.login.error()
      ? this.login.value()
      : undefined,
  );
  protected readonly name = computed(() => storeName(this.store()));
  protected readonly isAccepted = signal(false);
  /** The user is at the store. */
  protected readonly isOpened = signal(false);
  /** Steam replaces its code every few seconds. */
  protected readonly url = signal('');
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  constructor() {
    pollWhileVisible({ isLoading: this.busy, reload: () => this.ask() }, ASK_MS);
  }

  protected accept(isAccepted: boolean): void {
    this.isAccepted.set(isAccepted);
    this.isOpened.set(false);
    this.url.set('');
    this.error.set('');
  }

  /** Whoever has the right address does not need the button. */
  protected paste(address: string, redirect: string): void {
    if (address.trim().startsWith(redirect.split('?')[0]) && address.includes('code=')) {
      this.connect(address);
    }
  }

  /** Whether the user has confirmed the login meanwhile. */
  private ask(): void {
    // Not only after a click: the link may also be opened with the middle button or a menu.
    if (this.target()?.redirect !== null) return;
    trackLoading(this.busy, this.stores.checkLogin(this.instanceId(), this.store())).then(
      ({ connected, url }) => (connected ? this.finish() : this.url.set(url)),
      (error: Error) => {
        // Without a connection the login goes on.
        if (!(error instanceof ApiError)) return;
        this.error.set(error.message);
        this.isOpened.set(false);
        this.url.set('');
        this.login.reload();
      },
    );
  }

  private finish(): void {
    if (this.destroyRef.destroyed) return;
    this.connected.emit();
    this.dialog().nativeElement.close();
  }

  protected connect(address?: string): void {
    if (!address || this.busy()) return;
    this.error.set('');
    trackLoading(this.busy, this.stores.finishLogin(this.instanceId(), this.store(), address)).then(
      () => this.finish(),
      (error: Error) => {
        this.error.set(error.message);
        // With a wrong address, the page of the store that is still open stays valid. Otherwise it is used up.
        if (!(error instanceof ApiError && error.status === 400)) this.login.reload();
      },
    );
  }
}
