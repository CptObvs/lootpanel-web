import { Component, input, output, signal } from '@angular/core';
import { form, FormField, FormRoot, max, min, required } from '@angular/forms/signals';
import type { User } from '../../../shared/admin.service';
import { Button } from '../../../shared/components/button';
import { Modal } from '../../../shared/components/modal';
import { t } from '../../../shared/i18n/i18n';

/** Same as in the backend. */
const MAX_COINS = 1_000_000;

@Component({
  selector: 'app-gift-dialog',
  imports: [Button, FormField, FormRoot, Modal],
  template: `
    <dialog #dialog appModal aria-labelledby="gift-title" (close)="close.emit()">
      <form class="space-y-4" [formRoot]="form">
        <h2 id="gift-title" class="panel-title break-words">
          {{ t().admin.giftTitle(user().username) }}
        </h2>
        <div>
          <label for="gift-amount" class="field-label">{{ t().admin.giftAmount }}</label>
          <input
            id="gift-amount"
            type="number"
            class="field"
            [formField]="form.amount"
            [attr.aria-invalid]="form.amount().invalid()"
          />
        </div>
        @if (form().invalid()) {
          <p class="text-sm text-bad" role="alert">{{ t().rules.range(1, maxCoins) }}</p>
        }
        <div class="flex justify-end gap-2">
          <app-button variant="secondary" (click)="dialog.close()">{{
            t().common.cancel
          }}</app-button>
          <app-button type="submit">{{ t().admin.give }}</app-button>
        </div>
      </form>
    </dialog>
  `,
})
export class GiftDialog {
  protected readonly t = t;
  protected readonly maxCoins = MAX_COINS;
  readonly user = input.required<User>();
  readonly given = output<number>();
  readonly close = output();
  protected readonly form = form(
    signal<{ amount: number | null }>({ amount: 500 }),
    (path) => {
      required(path.amount);
      min(path.amount, 1);
      max(path.amount, MAX_COINS);
    },
    { submission: { action: async () => this.give() } },
  );

  private give(): void {
    this.given.emit(this.form.amount().value()!);
  }
}
