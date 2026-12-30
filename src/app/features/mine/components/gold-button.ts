import { Component, input } from '@angular/core';
import { Button } from '../../../shared/components/button';
import { formatShort } from '../../../shared/numbers';

/** Buys something for gold. While there is too little of it, it fills up. */
@Component({
  selector: 'app-gold-button',
  imports: [Button],
  host: { class: 'block w-24 shrink-0', '[class.pointer-events-none]': 'isOff()' },
  template: `
    <app-button
      [fullWidth]="true"
      [variant]="isOff() ? 'secondary' : 'primary'"
      [disabled]="isOff()"
    >
      <span class="sr-only">{{ name() }}</span>
      <span class="tabular-nums">{{ formatShort(price()) }}</span>
    </app-button>
    <div class="progress mt-1 h-1" [class.invisible]="gold() >= price()" aria-hidden="true">
      <div class="bg-accent" [style.width.%]="(gold() / price()) * 100"></div>
    </div>
  `,
})
export class GoldButton {
  protected readonly formatShort = formatShort;
  /** What a click does, for screen readers. */
  readonly name = input.required<string>();
  readonly price = input.required<number>();
  readonly gold = input.required<number>();

  protected isOff(): boolean {
    return this.gold() < this.price();
  }
}
