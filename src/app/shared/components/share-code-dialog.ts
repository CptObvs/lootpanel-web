import { Component, inject, input, output, signal } from '@angular/core';
import { t } from '../i18n/i18n';
import { trackLoading } from '../loading';
import type { FoundGame } from '../miner-types';
import { ShopService } from '../shop.service';
import { ToastService } from '../toast.service';
import { Button } from './button';
import { Modal } from './modal';

/** Puts a code that a bot has found into the shop. */
@Component({
  selector: 'app-share-code-dialog',
  imports: [Button, Modal],
  template: `
    <dialog #dialog appModal aria-labelledby="share-title" (close)="close.emit()">
      <form
        class="space-y-4"
        (submit)="$event.preventDefault(); share(price.valueAsNumber, dialog)"
      >
        <div>
          <h2 id="share-title" class="panel-title break-words">
            {{ t().games.shareTitle(game().title) }}
          </h2>
          <p class="text-muted">{{ t().games.shareText }}</p>
        </div>
        <div>
          <label for="share-price" class="field-label">{{ t().shop.price }}</label>
          <input
            #price
            id="share-price"
            type="number"
            class="field"
            required
            min="0"
            max="1000000"
            value="0"
            aria-describedby="share-price-hint"
          />
          <p id="share-price-hint" class="mt-1 text-xs text-muted">{{ t().shop.priceHint }}</p>
        </div>
        @if (error()) {
          <p class="text-bad" role="alert">{{ error() }}</p>
        }
        <div class="flex justify-end gap-2">
          <app-button variant="secondary" (click)="dialog.close()">{{
            t().common.cancel
          }}</app-button>
          <app-button type="submit" [loading]="busy()">{{ t().games.share }}</app-button>
        </div>
      </form>
    </dialog>
  `,
})
export class ShareCodeDialog {
  protected readonly t = t;
  private readonly shop = inject(ShopService);
  private readonly toast = inject(ToastService);
  readonly game = input.required<FoundGame>();
  readonly shared = output();
  readonly close = output();
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected share(price: number, dialog: HTMLDialogElement): void {
    if (this.busy()) return;
    this.error.set('');
    const { instance_id, code } = this.game();
    trackLoading(this.busy, this.shop.shareCode({ instance_id, code: code!, price })).then(
      () => {
        this.toast.show(t().shop.approved, 'success');
        this.shared.emit();
        dialog.close();
      },
      (error: Error) => this.error.set(error.message),
    );
  }
}
