import { Component, input, output } from '@angular/core';
import { t } from '../../../shared/i18n/i18n';

const CHIPS = [
  { value: 1, color: 'chip-white' },
  { value: 5, color: 'chip-red' },
  { value: 25, color: 'chip-green' },
  { value: 100, color: 'chip-black' },
];

/** The chosen chip, or the largest one below it that the coins are enough for. 0 if there is none. */
export function affordableChip(chosen: number, coins: number): number {
  return CHIPS.filter(({ value }) => value <= Math.min(chosen, coins)).at(-1)?.value ?? 0;
}

/** How many coins to bet at once. Nobody can choose more than they have. */
@Component({
  selector: 'app-chip-choice',
  host: { class: 'flex gap-2 max-sm:w-full', role: 'group', '[attr.aria-label]': 't().casino.bet' },
  template: `
    @for (chip of chips; track chip.value) {
      <button
        type="button"
        [class]="'chip ' + chip.color"
        [disabled]="chip.value > coins()"
        [attr.aria-pressed]="value() === chip.value"
        (click)="chosen.emit(chip.value)"
      >
        {{ chip.value }}
      </button>
    }
  `,
})
export class ChipChoice {
  protected readonly t = t;
  protected readonly chips = CHIPS;
  readonly value = input.required<number>();
  /** Those left to bet. */
  readonly coins = input.required<number>();
  readonly chosen = output<number>();
}
