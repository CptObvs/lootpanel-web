import { Component, inject, input, output, signal } from '@angular/core';
import { Button } from '../../../shared/components/button';
import { Modal } from '../../../shared/components/modal';
import { t } from '../../../shared/i18n/i18n';
import { trackLoading } from '../../../shared/loading';
import { formatNumber } from '../../../shared/numbers';
import { ShopService } from '../../../shared/shop.service';

/** What to shout into the chat. */
@Component({
  selector: 'app-megaphone-dialog',
  imports: [Button, Modal],
  template: `
    <dialog #dialog appModal aria-labelledby="megaphone-title" (close)="close.emit()">
      <form class="space-y-4" (submit)="$event.preventDefault(); send(message.value, dialog)">
        <div>
          <h2 id="megaphone-title" class="panel-title">{{ t().shop.extraTexts.megaphone.name }}</h2>
          <p class="text-muted">{{ t().shop.extraTexts.megaphone.text }}</p>
        </div>
        <input
          #message
          class="field"
          pattern=".*\\S.*"
          required
          maxlength="300"
          autocomplete="off"
          [attr.aria-label]="t().community.message"
          [placeholder]="t().community.message"
        />
        @if (error()) {
          <p class="text-bad" role="alert">{{ error() }}</p>
        }
        <div class="flex justify-end gap-2">
          <app-button variant="secondary" (click)="dialog.close()">{{
            t().common.cancel
          }}</app-button>
          <app-button type="submit" [loading]="busy()">{{
            t().shop.shoutFor(formatNumber(price()))
          }}</app-button>
        </div>
      </form>
    </dialog>
  `,
})
export class MegaphoneDialog {
  protected readonly t = t;
  protected readonly formatNumber = formatNumber;
  private readonly shop = inject(ShopService);
  readonly price = input.required<number>();
  readonly sent = output();
  readonly close = output();
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected send(message: string, dialog: HTMLDialogElement): void {
    if (this.busy()) return;
    trackLoading(this.busy, this.shop.buyExtra('megaphone', { message: message.trim() })).then(
      () => {
        this.sent.emit();
        dialog.close();
      },
      (error: Error) => this.error.set(error.message),
    );
  }
}
