import { Component, inject, input, output, signal } from '@angular/core';
import { Button } from '../../../shared/components/button';
import { Modal } from '../../../shared/components/modal';
import { t } from '../../../shared/i18n/i18n';
import { trackLoading } from '../../../shared/loading';
import { formatNumber } from '../../../shared/numbers';
import { ShopService, type UserBadge } from '../../../shared/shop.service';

const BADGES: UserBadge[] = ['lucky', 'unlucky', 'night_owl', 'boss', 'vip', 'birthday'];

/** Which word to wear for a day. */
@Component({
  selector: 'app-badge-dialog',
  imports: [Button, Modal],
  template: `
    <dialog #dialog appModal aria-labelledby="badge-title" (close)="close.emit()">
      <form class="space-y-4" (submit)="$event.preventDefault(); buy(dialog)">
        <div>
          <h2 id="badge-title" class="panel-title">{{ t().shop.extraTexts.badge.name }}</h2>
          <p class="text-muted">{{ t().shop.extraTexts.badge.text }}</p>
        </div>
        <div class="grid grid-cols-2 gap-2" role="radiogroup" aria-labelledby="badge-title">
          @for (option of badges; track option) {
            <label class="choice">
              <input
                type="radio"
                name="badge"
                class="sr-only"
                [checked]="option === chosen()"
                (change)="chosen.set(option)"
              />
              <span class="font-semibold">{{ t().shop.badges[option] }}</span>
            </label>
          }
        </div>
        @if (error()) {
          <p class="text-bad" role="alert">{{ error() }}</p>
        }
        <div class="flex justify-end gap-2">
          <app-button variant="secondary" (click)="dialog.close()">{{
            t().common.cancel
          }}</app-button>
          <app-button type="submit" [loading]="busy()">{{
            t().shop.wearFor(formatNumber(price()))
          }}</app-button>
        </div>
      </form>
    </dialog>
  `,
})
export class BadgeDialog {
  protected readonly t = t;
  protected readonly formatNumber = formatNumber;
  protected readonly badges = BADGES;
  private readonly shop = inject(ShopService);
  readonly price = input.required<number>();
  readonly bought = output();
  readonly close = output();
  protected readonly chosen = signal(BADGES[0]);
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected buy(dialog: HTMLDialogElement): void {
    if (this.busy()) return;
    trackLoading(this.busy, this.shop.buyExtra('badge', { badge: this.chosen() })).then(
      () => {
        this.bought.emit();
        dialog.close();
      },
      (error: Error) => this.error.set(error.message),
    );
  }
}
