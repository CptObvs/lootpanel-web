import { Component, computed, ElementRef, inject, input, output, signal } from '@angular/core';
import { Sprite } from '../../../shared/components/sprite';
import { t } from '../../../shared/i18n/i18n';
import type { Duel } from '../../../shared/instances.service';
import { HUNT_SIZE, type HuntCell, huntCells, neighbour } from '../hunt-cells';

const STYLE: Record<HuntCell['kind'], string> = {
  closed: 'dig-closed',
  clue: 'bg-canvas shadow-groove',
  mine: 'border border-brand bg-brand/20',
  theirs: 'border border-line-strong bg-raised',
  left: 'border border-dashed border-line-strong',
};

/** The field of a treasure hunt. Works with the arrow keys, too. */
@Component({
  selector: 'app-hunt-board',
  imports: [Sprite],
  host: { class: 'block' },
  template: `
    <div class="grid grid-cols-7 gap-1" role="group" [attr.aria-label]="t().play.names.hunt">
      @for (cell of cells(); track cell.index) {
        <button
          type="button"
          class="relative grid aspect-square place-items-center rounded font-pixel text-lg leading-none sm:text-xl"
          [class]="style[cell.kind]"
          [class.outline-2]="cell.isLast"
          [class.outline-offset-1]="cell.isLast"
          [class.outline-line-strong]="cell.isLast"
          [tabindex]="cell.index === current() ? 0 : -1"
          [attr.aria-label]="label(cell)"
          [attr.aria-disabled]="!canDig() || cell.kind !== 'closed'"
          (focus)="current.set(cell.index)"
          (keydown)="move($event, cell.index)"
          (click)="canDig() && cell.kind === 'closed' && dig.emit(cell.index)"
        >
          @switch (cell.kind) {
            @case ('clue') {
              {{ cell.clue || '' }}
            }
            @case ('closed') {}
            @default {
              <app-sprite
                name="chest"
                class="size-3/4"
                [class.grayscale]="cell.kind !== 'mine'"
                [class.opacity-50]="cell.kind === 'left'"
              />
              @if (cell.kind === 'mine') {
                <span
                  class="absolute right-0 bottom-0 rounded-tl px-1 font-sans text-[0.625rem] leading-3.5 font-bold bg-brand text-surface"
                  >✓</span
                >
              }
            }
          }
        </button>
      }
    </div>
  `,
})
export class HuntBoard {
  protected readonly t = t;
  protected readonly style = STYLE;
  readonly duel = input.required<Duel>();
  readonly busy = input(false);
  readonly dig = output<number>();
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly cells = computed(() => huntCells(this.duel().hunt!));
  protected readonly canDig = computed(() => this.duel().my_turn && !this.busy());
  /** The one cell that the tab key reaches, first in the middle. */
  protected readonly current = signal(Math.floor((HUNT_SIZE * HUNT_SIZE) / 2));

  protected move(event: KeyboardEvent, index: number): void {
    const next = neighbour(index, event.key);
    if (!event.key.startsWith('Arrow')) return;
    event.preventDefault();
    this.element.querySelectorAll('button')[next].focus();
  }

  protected label(cell: HuntCell): string {
    const place = t().play.cell(
      Math.floor(cell.index / HUNT_SIZE) + 1,
      (cell.index % HUNT_SIZE) + 1,
    );
    const { cells } = t().play;
    if (cell.kind === 'clue') return `${place}: ${cells.clue(cell.clue)}`;
    if (cell.kind === 'theirs') return `${place}: ${cells.theirs(this.duel().opponent.username)}`;
    return `${place}: ${cells[cell.kind]}`;
  }
}
