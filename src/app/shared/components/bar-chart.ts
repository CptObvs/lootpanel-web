import { booleanAttribute, Component, computed, input, linkedSignal } from '@angular/core';
import { formatNumber } from '../numbers';

export interface Bar {
  label: string;
  /** Bars below zero go down. */
  value: number;
}

/** A chart with fewer bars says nothing, at least on a card. */
export const hasSeveral = (bars: Bar[]): boolean =>
  bars.filter(({ value }) => value !== 0).length > 1;

const percent = (share: number) => `${share * 100}%`;

/** Bars over time. Shows the value of the one that is pointed at, otherwise of the latest. */
@Component({
  selector: 'app-bar-chart',
  host: { class: 'block' },
  template: `
    <div class="flex items-baseline justify-between gap-4">
      @if (small()) {
        <p class="text-xs text-muted">{{ title() }}</p>
      } @else {
        <h2 class="panel-title">{{ title() }}</h2>
      }
      @if (shown(); as bar) {
        <p
          class="text-muted tabular-nums"
          [class]="small() ? 'text-xs' : 'text-sm'"
          aria-hidden="true"
        >
          {{ bar.label }} <span class="ml-1 font-semibold text-ink">{{ format()(bar.value) }}</span>
        </p>
      }
    </div>
    <ol
      class="relative flex"
      [class]="small() ? 'mt-1.5 h-12' : 'mt-4 h-36'"
      (pointerleave)="pointedAt.set(null)"
    >
      @for (bar of drawn(); track $index) {
        <li
          class="relative flex-1"
          (pointerenter)="pointedAt.set($index)"
          (pointerdown)="pointedAt.set($index)"
        >
          <span class="sr-only">{{ bar.label }}: {{ format()(bar.value) }}</span>
          <span
            class="absolute inset-x-px mx-auto max-w-6"
            [class]="
              $index === (pointedAt() ?? $count - 1)
                ? 'bg-ink forced-colors:bg-[Highlight]'
                : 'bg-muted/70 forced-colors:bg-[CanvasText]'
            "
            [style.top]="bar.top"
            [style.height]="bar.height"
          ></span>
        </li>
      }
      <li
        class="pointer-events-none absolute inset-x-0 border-t border-line-strong/60"
        aria-hidden="true"
        [style.top]="zero()"
      ></li>
    </ol>
    @if (!small()) {
      <p class="mt-2 flex justify-between text-xs text-muted" aria-hidden="true">
        <span>{{ bars()[0]?.label }}</span>
        <span>{{ bars().at(-1)?.label }}</span>
      </p>
    }
  `,
})
export class BarChart {
  readonly title = input.required<string>();
  readonly bars = input.required<Bar[]>();
  /** For cards. */
  readonly small = input(false, { transform: booleanAttribute });
  readonly format = input<(value: number) => string>(formatNumber);

  protected readonly pointedAt = linkedSignal<Bar[], number | null>({
    source: this.bars,
    computation: () => null,
  });
  protected readonly shown = computed(() => this.bars().at(this.pointedAt() ?? -1));

  private readonly range = computed(() => {
    const values = this.bars().map(({ value }) => value);
    const max = Math.max(0, ...values);
    const min = Math.min(0, ...values);
    return { max, size: max - min || 1 };
  });
  protected readonly zero = computed(() => {
    const { max, size } = this.range();
    return max === 0 && size === 1 ? '100%' : percent(max / size);
  });
  protected readonly drawn = computed(() => {
    const { max, size } = this.range();
    return this.bars().map((bar) => ({
      ...bar,
      top: percent((max - Math.max(0, bar.value)) / size),
      height: percent(Math.abs(bar.value) / size),
    }));
  });
}
