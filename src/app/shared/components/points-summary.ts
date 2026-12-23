import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { t } from '../i18n/i18n';
import type { Instance } from '../miner-types';
import { formatChange, formatNumber, sum } from '../numbers';
import { injectPoints, pointsByDay } from '../results';
import { BarChart } from './bar-chart';

const MAX_NAMES = 4;

/** What a points miner has collected, for its card. */
@Component({
  selector: 'app-points-summary',
  imports: [BarChart, RouterLink],
  template: `
    @if (instance().streamers.length === 0) {
      <p class="text-sm text-muted">
        {{ t().twitch.noStreamers }}
        <a [routerLink]="['/instances', instance().id]" class="link">{{
          t().twitch.addStreamers
        }}</a>
      </p>
    } @else {
      <p class="flex flex-wrap items-baseline gap-x-2 tabular-nums">
        <span class="text-2xl font-semibold">{{ total() }}</span>
        <span class="text-sm text-muted">{{ t().twitch.points }}</span>
        @if (today(); as change) {
          <span class="ml-auto text-sm font-medium" [class.text-good]="change > 0"
            >{{ formatChange(change) }} {{ t().results.today }}</span
          >
        }
      </p>
      <ul class="mt-2 flex flex-wrap gap-1.5" [attr.aria-label]="t().twitch.streamers">
        @for (streamer of shown(); track streamer.name) {
          <li class="tag">
            @if (streamer.online) {
              <span class="size-1.5 rounded-full bg-good"></span>
              <span class="sr-only">{{ t().results.live }}:</span>
            }
            {{ streamer.name }}
          </li>
        }
        @if (hidden() > 0) {
          <li class="tag">+{{ hidden() }}</li>
        }
      </ul>
      @if (hasChart()) {
        <app-bar-chart
          class="mt-4"
          small
          [title]="t().results.pointsPerDay"
          [bars]="days()"
          [format]="formatChange"
        />
      }
    }
  `,
})
export class PointsSummary {
  protected readonly t = t;
  protected readonly formatChange = formatChange;
  readonly instance = input.required<Instance>();

  private readonly points = injectPoints(computed(() => this.instance().id));
  protected readonly days = computed(() => pointsByDay(this.points.value()));
  protected readonly hasChart = computed(() => this.days().some(({ value }) => value !== 0));
  /** Those who are live first. */
  private readonly streamers = computed(() =>
    [...(this.points.value()?.streamers ?? [])].sort((a, b) => +b.online - +a.online),
  );
  protected readonly shown = computed(() => this.streamers().slice(0, MAX_NAMES));
  protected readonly hidden = computed(() => this.streamers().length - this.shown().length);
  protected readonly total = computed(() => {
    const known = this.streamers().flatMap(({ points }) => points ?? []);
    return known.length > 0 ? formatNumber(sum(known)) : '–';
  });
  protected readonly today = computed(() => sum(this.streamers().map(({ today }) => today)));
}
