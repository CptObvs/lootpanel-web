import { Component, effect, ElementRef, input, viewChild } from '@angular/core';
import { burst } from '../effects';
import type { SpriteName } from '../sprites';
import { Sprite } from './sprite';

/** In a row, on a card, or on the screen of a bot's own page. */
export type FigureSize = 'row' | 'card' | 'screen';

const STYLE: Record<FigureSize, { sprite: string; value: string }> = {
  row: { sprite: 'size-4', value: 'text-lg font-bold tracking-tight' },
  card: { sprite: 'size-8', value: 'text-3xl font-bold tracking-tight' },
  screen: { sprite: 'size-8 sm:size-12', value: 'font-pixel text-4xl sm:text-5xl' },
};

/** What a bot has collected, as one big number. How it has changed goes inside the element. */
@Component({
  selector: 'app-card-figure',
  imports: [Sprite],
  host: { class: 'flex items-center gap-2 tabular-nums' },
  template: `
    <app-sprite #picture class="shrink-0" [class]="style[size()].sprite" [name]="sprite()" />
    <span class="flex min-w-0 flex-wrap items-baseline gap-x-2">
      <span [class]="style[size()].value">{{ value() }}</span>
      <span class="text-sm text-muted">{{ label() }}</span>
      <span class="text-sm font-semibold text-good empty:hidden"><ng-content /></span>
    </span>
  `,
})
export class CardFigure {
  protected readonly style = STYLE;
  readonly value = input.required<string | number>();
  readonly label = input.required<string>();
  readonly sprite = input.required<SpriteName>();
  readonly size = input<FigureSize>('card');
  private readonly picture = viewChild.required('picture', { read: ElementRef<HTMLElement> });

  constructor() {
    let before: number | undefined;
    effect(() => {
      const now = +String(this.value()).replace(/\D/g, '');
      if (before !== undefined && now > before) burst(this.picture().nativeElement);
      before = now;
    });
  }
}
