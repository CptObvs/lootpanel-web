import { Component, ElementRef, input, viewChild } from '@angular/core';
import { canAnimate } from '../../../shared/effects';
import { colorOf, distance, edgeTimes, rolled, TURNS, WHEEL } from '../roulette';
import { playWheel } from '../sounds';

const SPIN_MS = 4_500;
/** Enough for straight lines between them to look round. */
const STEPS = 90;
const SETTLE_MS = 250;
/** It may stop anywhere on the number before it slips into the middle, as a part of its width. */
const MAX_MISS = 0.42;
/** Ticks closer together would become a tone, and the pointer would only tremble. */
const SHORTEST_PAUSE = 60 / SPIN_MS;
const PUSH = 90 / SPIN_MS;
/** Turns in front of the one that rests at the pointer, and behind the last one. */
const SPARE_TURNS = 1;

/** The numbers of the wheel roll by as a strip, until one stops at the pointer. */
@Component({
  selector: 'app-roulette-strip',
  host: { class: 'strip', 'aria-hidden': 'true', '[class.strip-landed]': 'landed()' },
  template: `
    <div class="strip-window">
      <div #band class="strip-band" [style.transform]="at(rest(number()))">
        @for (tile of tiles; track $index) {
          <span
            class="strip-tile"
            [class]="'roulette-' + colorOf(tile)"
            [class.strip-hit]="landed() && $index === rest(number())"
            >{{ tile }}</span
          >
        }
      </div>
    </div>
    <i #pointer class="strip-pointer"></i>
  `,
})
export class RouletteStrip {
  protected readonly colorOf = colorOf;
  protected readonly tiles = Array.from(
    // It rests somewhere in one turn, and may roll nearly one more than the full ones.
    { length: 1 + TURNS + 1 + 2 * SPARE_TURNS },
    () => WHEEL,
  ).flat();
  /** The one at the pointer. */
  readonly number = input.required<number>();
  /** It has just stopped there. */
  readonly landed = input.required<boolean>();
  private readonly band = viewChild.required<ElementRef<HTMLElement>>('band');
  private readonly pointer = viewChild.required<ElementRef<HTMLElement>>('pointer');

  protected readonly rest = (number: number): number =>
    SPARE_TURNS * WHEEL.length + WHEEL.indexOf(number);

  /** With the middle of this tile at the pointer. */
  protected readonly at = (tile: number): string =>
    `translateX(calc(var(--tile) * ${-(tile + 0.5)}))`;

  /** Runs until the strip lies still. Set the number afterwards. */
  async spin(to: number, isAudible: boolean): Promise<void> {
    const band = this.band().nativeElement;
    // Nobody would see it, and browsers stop animations in the background.
    if (!canAnimate(band) || document.hidden) return;
    const start = this.rest(this.number());
    const end = start + distance(this.number(), to);
    const way = end - start + (Math.random() * 2 - 1) * MAX_MISS;
    let last = -1;
    const ticks = edgeTimes(way).filter((time) => {
      if (time - last < SHORTEST_PAUSE) return false;
      last = time;
      return true;
    });
    if (isAudible) playWheel(ticks.map((time) => (time * SPIN_MS) / 1_000));
    const roll = Array.from({ length: STEPS + 1 }, (_, step) => ({
      transform: this.at(start + way * rolled(step / STEPS)),
    }));
    // The edges of the numbers push the pointer aside.
    const pushes = ticks.flatMap((offset, index) => [
      { offset, transform: 'rotate(22deg)' },
      {
        offset: Math.min(offset + PUSH, (offset + (ticks[index + 1] ?? 1)) / 2),
        transform: 'none',
      },
    ]);
    this.pointer().nativeElement.animate([{ offset: 0 }, ...pushes, { offset: 1 }], SPIN_MS);
    const skip = () => band.getAnimations().forEach((animation) => animation.finish());
    document.addEventListener('visibilitychange', skip);
    try {
      await band.animate(roll, { duration: SPIN_MS, fill: 'forwards' }).finished;
      const settle = [{ transform: this.at(start + way) }, { transform: this.at(end) }];
      await band.animate(settle, { duration: SETTLE_MS, easing: 'ease-in-out', fill: 'forwards' })
        .finished;
    } catch {
      // The user has left the page meanwhile.
    } finally {
      document.removeEventListener('visibilitychange', skip);
    }
  }

  /** The strip rests at its number again, which looks the same. */
  reset(): void {
    this.band()
      .nativeElement.getAnimations?.()
      .forEach((animation) => animation.cancel());
  }
}
