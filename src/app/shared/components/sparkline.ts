import { Component, computed, input } from '@angular/core';
import { risingLine } from '../bars';

/** How a sum has grown, as a line without numbers. Those are next to it. */
@Component({
  selector: 'app-sparkline',
  host: { class: 'block', 'aria-hidden': 'true' },
  template: `
    @if (points()) {
      <svg class="size-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none">
        <polyline
          class="stroke-brand forced-colors:stroke-[CanvasText]"
          fill="none"
          stroke-width="2"
          stroke-linejoin="round"
          vector-effect="non-scaling-stroke"
          [attr.points]="points()"
        />
      </svg>
    }
  `,
})
export class Sparkline {
  /** The changes, the oldest first. */
  readonly changes = input.required<number[]>();
  protected readonly points = computed(() => risingLine(this.changes()));
}
