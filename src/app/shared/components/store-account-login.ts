import { Component, computed, inject, input, output, signal } from '@angular/core';
import { ApiError } from '../../api/request';
import { t } from '../i18n/i18n';
import { lastingResource } from '../lasting-resource';
import { trackLoading } from '../loading';
import type { GameStore } from '../miner-types';
import { storeName } from '../stores';
import { StoresService } from '../stores.service';
import { Button } from './button';
import { Icon } from './icon';
import { Modal } from './modal';

/** Connects an account. The user logs in on the store's own page and brings back its last address. */
@Component({
  selector: 'app-store-account-login',
  imports: [Button, Icon, Modal],
  template: `
    <dialog #dialog appModal aria-labelledby="store-login-title" (close)="close.emit()">
      <form class="space-y-4" (submit)="$event.preventDefault(); connect(address.value, dialog)">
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
            (change)="isAccepted.set(box.checked)"
          />
          {{ text().risk(name()) }}
        </label>
        <ol class="list-decimal space-y-4 pl-5" [class.opacity-50]="!isAccepted()">
          <li>
            <p>{{ text().open(name()) }}</p>
            @if (isAccepted() && login.value(); as target) {
              <a
                [href]="target.url"
                target="_blank"
                rel="noopener"
                class="button button-secondary mt-2"
                ><app-icon name="external" />{{ text().openAction(name()) }}</a
              >
            } @else {
              <app-button class="mt-2" variant="secondary" [disabled]="true">{{
                text().openAction(name())
              }}</app-button>
            }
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
              [placeholder]="login.value()?.redirect ?? ''"
              [disabled]="!isAccepted()"
            />
          </li>
        </ol>
        @if (store() === 'gog') {
          <p class="text-xs text-muted">{{ text().gog }}</p>
        }
        @if (error() || login.error(); as message) {
          <p class="text-bad" role="alert">{{ message }}</p>
        }
        <div class="flex justify-end gap-2">
          <app-button variant="secondary" (click)="dialog.close()">{{
            t().common.cancel
          }}</app-button>
          <app-button type="submit" [loading]="busy()">{{ text().connect }}</app-button>
        </div>
      </form>
    </dialog>
  `,
})
export class StoreAccountLogin {
  protected readonly t = t;
  protected readonly text = computed(() => t().stores.login);
  private readonly stores = inject(StoresService);
  readonly store = input.required<GameStore>();
  readonly connected = output();
  readonly close = output();
  protected readonly login = lastingResource({
    params: () => this.store(),
    loader: ({ params }) => this.stores.startLogin(params),
  });
  protected readonly name = computed(() => storeName(this.store()));
  protected readonly isAccepted = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected connect(address: string, dialog: HTMLDialogElement): void {
    if (this.busy()) return;
    this.error.set('');
    trackLoading(this.busy, this.stores.finishLogin(this.store(), address)).then(
      () => {
        this.connected.emit();
        dialog.close();
      },
      (error: Error) => {
        this.error.set(error.message);
        // With a wrong address, the page of the store that is still open stays valid. Otherwise it is used up.
        if (!(error instanceof ApiError && error.status === 400)) this.login.reload();
      },
    );
  }
}
