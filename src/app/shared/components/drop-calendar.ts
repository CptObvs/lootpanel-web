import { Component, computed, input, linkedSignal } from '@angular/core';
import { t } from '../i18n/i18n';
import { type CalendarDay, calendarOf, formatDay } from '../periods';

const WEEKS = 26;
const SHADES = ['bg-raised', 'bg-brand/40', 'bg-brand/70', 'bg-brand'];

/** A pixel for each day of the last half year, the darker the more drops. */
@Component({
  selector: 'app-drop-calendar',
  host: { class: 'block' },
  template: `
    <div class="flex items-baseline justify-between gap-4">
      <h2 class="panel-title">{{ t().drops.calendar }}</h2>
      @if (shown(); as day) {
        <p class="text-sm text-muted tabular-nums" aria-hidden="true">
          {{ formatDay(day.day) }}
          <span class="ml-1 font-semibold text-ink">{{ day.count }}</span>
        </p>
      }
    </div>
    <div
      class="mt-4 grid grid-flow-col grid-cols-26 grid-rows-7 gap-0.5 sm:gap-1"
      aria-hidden="true"
      (pointerleave)="pointedAt.set(undefined)"
    >
      @for (day of days(); track day.day) {
        <i
          class="aspect-square rounded-[2px] hover:outline-2 hover:outline-ink forced-colors:border"
          [class]="shades[min(day.count)]"
          [class.forced-colors:bg-[Highlight]]="day.count > 0"
          (pointerenter)="pointedAt.set(day)"
          (pointerdown)="pointedAt.set(day)"
        ></i>
      }
    </div>
    <p class="mt-2 flex justify-between text-xs text-muted" aria-hidden="true">
      <span>{{ formatDay(days()[0].day) }}</span>
      <span>{{ t().results.today }}</span>
    </p>
    <ul class="sr-only">
      @for (day of withDrops(); track day.day) {
        <li>{{ formatDay(day.day) }}: {{ day.count }}</li>
      }
    </ul>
  `,
})
export class DropCalendar {
  protected readonly t = t;
  protected readonly formatDay = formatDay;
  protected readonly shades = SHADES;
  readonly times = input.required<string[]>();
  protected readonly days = computed(() => calendarOf(this.times(), WEEKS));
  protected readonly withDrops = computed(() => this.days().filter(({ count }) => count > 0));
  protected readonly pointedAt = linkedSignal<CalendarDay[], CalendarDay | undefined>({
    source: this.days,
    computation: () => undefined,
  });
  /** The last day with a drop, until one is pointed at. */
  protected readonly shown = computed(() => this.pointedAt() ?? this.withDrops().at(-1));

  protected min(count: number): number {
    return Math.min(count, SHADES.length - 1);
  }
}
