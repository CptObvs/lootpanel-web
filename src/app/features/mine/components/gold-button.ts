import { Component, inject, input } from '@angular/core';
import { Button } from '../../../shared/components/button';
import { Sprite } from '../../../shared/components/sprite';
import { formatShort } from '../../../shared/numbers';
import { MineGame } from '../mine-game';

/** Buys something for gold. While there is too little of it, it fills up. */
@Component({
  selector: 'app-gold-button',
  imports: [Button, Sprite],
  host: { class: 'block w-24 shrink-0', '[class.pointer-events-none]': 'isOff()' },
  template: `
    <app-button
      [fullWidth]="true"
      [variant]="isOff() ? 'secondary' : 'primary'"
      [disabled]="isOff()"
    >
      <span class="sr-only">{{ name() }}</span>
      <app-sprite class="-ml-1 size-4 shrink-0" name="nugget" />
      <span class="tabular-nums">{{ formatShort(price()) }}</span>
    </app-button>
    <div class="progress mt-1 h-1" [class.invisible]="gold() >= price()" aria-hidden="true">
      <div class="bg-accent" [style.width.%]="(gold() / price()) * 100"></div>
    </div>
  `,
})
export class GoldButton {
  protected readonly formatShort = formatShort;
  private readonly game = inject(MineGame);
  /** What a click does, for screen readers. */
  readonly name = input.required<string>();
  readonly price = input.required<number>();
  readonly gold = input.required<number>();

  protected isOff(): boolean {
    return this.gold() < this.price() || this.game.isOffline();
  }
}
