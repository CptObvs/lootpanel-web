import { Component, inject, input, output, signal } from '@angular/core';
import { Button } from '../../../shared/components/button';
import { GameField } from '../../../shared/components/game-field';
import { Modal } from '../../../shared/components/modal';
import { t } from '../../../shared/i18n/i18n';
import { trackLoading } from '../../../shared/loading';
import { type Reward, ShopService, type StoreGame } from '../../../shared/shop.service';

/** As in the API. */
const MAX_KEYS = 200;
const MAX_KEY_LENGTH = 500;

/** A new reward for the shop, or more keys for one. */
@Component({
  selector: 'app-reward-dialog',
  imports: [Button, GameField, Modal],
  template: `
    <dialog #dialog appModal aria-labelledby="reward-title" (close)="close.emit()">
      <form #form class="space-y-4" (submit)="$event.preventDefault(); save(form, dialog)">
        <h2 id="reward-title" class="panel-title break-words">
          {{ reward()?.title ?? t().shop.newReward }}
        </h2>
        @if (!reward()) {
          <app-game-field fieldId="reward-name" [(title)]="title" [(game)]="game" />
          <div>
            <label for="reward-note" class="field-label">{{ t().shop.note }}</label>
            <input
              name="note"
              id="reward-note"
              class="field"
              maxlength="300"
              autocomplete="off"
              [placeholder]="t().shop.notePlaceholder"
            />
          </div>
          <div>
            <label for="reward-price" class="field-label">{{ t().shop.price }}</label>
            <input
              name="price"
              id="reward-price"
              type="number"
              class="field"
              required
              min="0"
              max="1000000"
              value="500"
              aria-describedby="reward-price-hint"
            />
            <p id="reward-price-hint" class="mt-1 text-xs text-muted">{{ t().shop.priceHint }}</p>
          </div>
        }
        <div>
          <label for="reward-items" class="field-label">{{ t().shop.items }}</label>
          <textarea
            name="items"
            id="reward-items"
            class="field h-32! py-2 font-mono"
            required
            spellcheck="false"
            aria-describedby="reward-items-hint"
          ></textarea>
          <p id="reward-items-hint" class="mt-1 text-xs text-muted">{{ t().shop.itemsHint }}</p>
        </div>
        @if (error()) {
          <p class="text-bad" role="alert">{{ error() }}</p>
        }
        <div class="flex justify-end gap-2">
          <app-button variant="secondary" (click)="dialog.close()">{{
            t().common.cancel
          }}</app-button>
          <app-button type="submit" [loading]="busy()">{{ t().shop.add }}</app-button>
        </div>
      </form>
    </dialog>
  `,
})
export class RewardDialog {
  protected readonly t = t;
  private readonly shop = inject(ShopService);
  /** Null for a new one. */
  readonly reward = input.required<Reward | null>();
  readonly saved = output();
  readonly close = output();
  protected readonly title = signal('');
  protected readonly game = signal<StoreGame | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected save(form: HTMLFormElement, dialog: HTMLDialogElement): void {
    if (this.busy()) return;
    this.error.set('');
    const fields = new FormData(form);
    const text = (name: string) => String(fields.get(name) ?? '');
    const items = text('items')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    const reward = this.reward();
    if (
      items.length === 0 ||
      items.length > MAX_KEYS ||
      items.some((key) => key.length > MAX_KEY_LENGTH)
    ) {
      this.error.set(t().shop.itemsLimit(MAX_KEYS));
      return;
    }
    const action = reward
      ? this.shop.restock(reward.id, items)
      : this.shop.add({
          title: this.title(),
          note: text('note'),
          price: +text('price'),
          items,
          url: this.game()?.url,
        });
    trackLoading(this.busy, action).then(
      () => {
        this.saved.emit();
        dialog.close();
      },
      (error: Error) => this.error.set(error.message),
    );
  }
}
