import { Component, input } from '@angular/core';
import { Sprite } from '../../../shared/components/sprite';
import type { SpriteName } from '../../../shared/sprites';

/** How far something is: what it is, a number and a bar. */
@Component({
  selector: 'app-mine-meter',
  imports: [Sprite],
  host: { class: 'flex items-center gap-2.5' },
  template: `
    <app-sprite class="size-6 shrink-0" [name]="sprite()" />
    <div class="min-w-0 flex-1 text-xs">
      <p class="flex justify-between gap-3">
        <span class="font-medium">{{ label() }}</span>
        <span class="whitespace-nowrap text-muted tabular-nums">{{ value() }}</span>
      </p>
      <div class="progress mt-1 h-2" aria-hidden="true">
        <div class="bg-accent" [style.width.%]="share() * 100"></div>
      </div>
    </div>
  `,
})
export class MineMeter {
  readonly sprite = input.required<SpriteName>();
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  /** From 0 to 1. */
  readonly share = input.required<number>();
}
