import { Component, model } from '@angular/core';
import { t } from '../../../shared/i18n/i18n';

const CHIPS = [
  { value: 1, color: 'chip-white' },
  { value: 5, color: 'chip-red' },
  { value: 25, color: 'chip-green' },
  { value: 100, color: 'chip-black' },
];

/** How many coins to bet at once. */
@Component({
  selector: 'app-chip-choice',
  host: { class: 'flex gap-2 max-sm:w-full', role: 'group', '[attr.aria-label]': 't().casino.bet' },
  template: `
    @for (chip of chips; track chip.value) {
      <button
        type="button"
        [class]="'chip ' + chip.color"
        [attr.aria-pressed]="value() === chip.value"
        (click)="value.set(chip.value)"
      >
        {{ chip.value }}
      </button>
    }
  `,
})
export class ChipChoice {
  protected readonly t = t;
  protected readonly chips = CHIPS;
  readonly value = model.required<number>();
}
