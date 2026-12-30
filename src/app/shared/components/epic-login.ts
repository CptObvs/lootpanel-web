import { Component, inject, output, signal } from '@angular/core';
import { ApiError } from '../../api/request';
import { type EpicAccount, EpicService } from '../epic.service';
import { t } from '../i18n/i18n';
import { lastingResource } from '../lasting-resource';
import { trackLoading } from '../loading';
import { Button } from './button';
import { Icon } from './icon';
import { Modal } from './modal';

/** Connects an Epic account. The user logs in on Epic's own page and brings back its last address. */
@Component({
  selector: 'app-epic-login',
  imports: [Button, Icon, Modal],
  template: `
    <dialog #dialog appModal aria-labelledby="epic-login-title" (close)="close.emit()">
      <form class="space-y-4" (submit)="$event.preventDefault(); connect(address.value, dialog)">
        <div>
          <h2 id="epic-login-title" class="panel-title">{{ t().epic.login.title }}</h2>
          <p class="text-muted">{{ t().epic.login.text }}</p>
        </div>
        <label class="flex cursor-pointer items-start gap-3 text-sm">
          <input
            #box
            type="checkbox"
            required
            class="mt-0.5 size-5 shrink-0 accent-brand"
            (change)="isAccepted.set(box.checked)"
          />
          {{ t().epic.login.risk }}
        </label>
        <ol class="list-decimal space-y-4 pl-5" [class.opacity-50]="!isAccepted()">
          <li>
            <p>{{ t().epic.login.open }}</p>
            @if (isAccepted() && login.value(); as target) {
              <a
                [href]="target.url"
                target="_blank"
                rel="noopener"
                class="button button-secondary mt-2"
                ><app-icon name="external" />{{ t().epic.login.openAction }}</a
              >
            } @else {
              <app-button class="mt-2" variant="secondary" [disabled]="true">{{
                t().epic.login.openAction
              }}</app-button>
            }
          </li>
          <li>
            <label for="epic-address">{{ t().epic.login.copy }}</label>
            <input
              #address
              id="epic-address"
              class="field mt-2 font-mono"
              required
              autocomplete="off"
              spellcheck="false"
              placeholder="http://127.0.0.1:34112/launcher/…"
              [disabled]="!isAccepted()"
            />
          </li>
        </ol>
        @if (error() || login.error(); as message) {
          <p class="text-bad" role="alert">{{ message }}</p>
        }
        <div class="flex justify-end gap-2">
          <app-button variant="secondary" (click)="dialog.close()">{{
            t().common.cancel
          }}</app-button>
          <app-button type="submit" [loading]="busy()">{{ t().epic.login.connect }}</app-button>
        </div>
      </form>
    </dialog>
  `,
})
export class EpicLogin {
  protected readonly t = t;
  private readonly epic = inject(EpicService);
  readonly connected = output<EpicAccount>();
  readonly close = output();
  protected readonly login = lastingResource({ loader: () => this.epic.startLogin() });
  protected readonly isAccepted = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected connect(address: string, dialog: HTMLDialogElement): void {
    if (this.busy()) return;
    this.error.set('');
    trackLoading(this.busy, this.epic.finishLogin(address)).then(
      (account) => {
        this.connected.emit(account);
        dialog.close();
      },
      (error: Error) => {
        this.error.set(error.message);
        // With a wrong address, the page of Epic that is still open stays valid. Otherwise it is used up.
        if (!(error instanceof ApiError && error.status === 400)) this.login.reload();
      },
    );
  }
}
