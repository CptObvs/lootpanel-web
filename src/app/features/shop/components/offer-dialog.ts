import { Component, inject, output, signal } from '@angular/core';
import { Button } from '../../../shared/components/button';
import { Modal } from '../../../shared/components/modal';
import { t } from '../../../shared/i18n/i18n';
import { trackLoading } from '../../../shared/loading';
import { ShopService } from '../../../shared/shop.service';

/** Offers a key that the user does not need. */
@Component({
  selector: 'app-offer-dialog',
  imports: [Button, Modal],
  template: `
    <dialog #dialog appModal aria-labelledby="offer-title" (close)="close.emit()">
      <form
        class="space-y-4"
        (submit)="
          $event.preventDefault();
          offer(title.value, note.value, price.valueAsNumber, content.value, dialog)
        "
      >
        <div>
          <h2 id="offer-title" class="panel-title">{{ t().shop.offer }}</h2>
          <p class="text-muted">{{ t().shop.offerHint }}</p>
        </div>
        <div>
          <label for="offer-name" class="field-label">{{ t().shop.name }}</label>
          <input
            #title
            id="offer-name"
            class="field"
            pattern=".*\\S.*"
            required
            maxlength="100"
            autocomplete="off"
          />
        </div>
        <div>
          <label for="offer-content" class="field-label">{{ t().shop.key }}</label>
          <input
            #content
            pattern=".*\\S.*"
            id="offer-content"
            class="field font-mono"
            required
            maxlength="500"
            autocomplete="off"
            aria-describedby="offer-content-hint"
          />
          <p id="offer-content-hint" class="mt-1 text-xs text-muted">{{ t().shop.keyHint }}</p>
        </div>
        <div>
          <label for="offer-note" class="field-label">{{ t().shop.note }}</label>
          <input
            #note
            id="offer-note"
            class="field"
            maxlength="300"
            autocomplete="off"
            [placeholder]="t().shop.notePlaceholder"
          />
        </div>
        <div>
          <label for="offer-price" class="field-label">{{ t().shop.price }}</label>
          <input
            #price
            id="offer-price"
            type="number"
            class="field"
            required
            min="0"
            max="1000000"
            value="500"
            aria-describedby="offer-price-hint"
          />
          <p id="offer-price-hint" class="mt-1 text-xs text-muted">{{ t().shop.priceHint }}</p>
        </div>
        @if (error()) {
          <p class="text-bad" role="alert">{{ error() }}</p>
        }
        <div class="flex justify-end gap-2">
          <app-button variant="secondary" (click)="dialog.close()">{{
            t().common.cancel
          }}</app-button>
          <app-button type="submit" [loading]="busy()">{{ t().shop.sendOffer }}</app-button>
        </div>
      </form>
    </dialog>
  `,
})
export class OfferDialog {
  protected readonly t = t;
  private readonly shop = inject(ShopService);
  readonly offered = output();
  readonly close = output();
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected offer(
    title: string,
    note: string,
    price: number,
    content: string,
    dialog: HTMLDialogElement,
  ): void {
    if (this.busy()) return;
    this.error.set('');
    trackLoading(this.busy, this.shop.offer({ title, note, price, content })).then(
      () => {
        this.offered.emit();
        dialog.close();
      },
      (error: Error) => this.error.set(error.message),
    );
  }
}
