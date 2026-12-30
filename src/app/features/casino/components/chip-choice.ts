import { Component, model } from '@angular/core';
import { t } from '../../../shared/i18n/i18n';

const CHIPS = [1, 5, 25, 100];

/** How many coins to bet at once. */
@Component({
  selector: 'app-chip-choice',
  host: { class: 'flex items-center gap-2' },
  template: `
    <span class="text-xs font-medium" aria-hidden="true">{{ t().casino.bet }}</span>
    <div class="segments" role="group" [attr.aria-label]="t().casino.bet">
      @for (chip of chips; track chip) {
        <button type="button" [attr.aria-pressed]="value() === chip" (click)="value.set(chip)">
          {{ chip }}
        </button>
      }
    </div>
  `,
})
export class ChipChoice {
  protected readonly t = t;
  protected readonly chips = CHIPS;
  readonly value = model.required<number>();
}
