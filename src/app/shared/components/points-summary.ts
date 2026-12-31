import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { sinceFirstValue } from '../bars';
import { t } from '../i18n/i18n';
import type { Instance } from '../miner-types';
import { formatChange, formatNumber, sum } from '../numbers';
import { injectPoints, pointsByDay } from '../results';
import { BarChart, hasSeveral } from './bar-chart';
import { CardFigure, type FigureSize } from './card-figure';

const MAX_NAMES = 3;

/** What a points miner has collected, for its card. */
@Component({
  selector: 'app-points-summary',
  imports: [BarChart, CardFigure, RouterLink],
  host: { class: 'block space-y-3' },
  template: `
    @if (instance().streamers.length === 0) {
      <p class="text-sm text-muted">
        {{ t().twitch.noStreamers }}
        <a [routerLink]="['/instances', instance().id]" class="link relative">{{
          t().twitch.addStreamers
        }}</a>
      </p>
    } @else if (total(); as points) {
      <app-card-figure sprite="points" [size]="size()" [value]="points" [label]="t().twitch.points">
        @if (today(); as change) {
          <span [class.text-ink]="change < 0"
            >{{ formatChange(change) }} {{ t().results.today }}</span
          >
        }
      </app-card-figure>
      @if (size() === 'card') {
        <ul class="flex flex-wrap gap-1.5" [attr.aria-label]="t().twitch.streamers">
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
        @if (hasSeveral(days())) {
          <app-bar-chart
            small
            [title]="t().results.pointsPerDay"
            [bars]="days()"
            [format]="formatChange"
          />
        }
      }
    }
  `,
})
export class PointsSummary {
  protected readonly t = t;
  protected readonly hasSeveral = hasSeveral;
  protected readonly formatChange = formatChange;
  readonly instance = input.required<Instance>();
  /** Only a card has room for more than the number. */
  readonly size = input<FigureSize>('card');

  private readonly points = injectPoints(computed(() => this.instance().id));
  protected readonly days = computed(() => sinceFirstValue(pointsByDay(this.points.value())));
  /** Those who are live first. */
  private readonly streamers = computed(() =>
    [...(this.points.value()?.streamers ?? [])].sort((a, b) => +b.online - +a.online),
  );
  protected readonly shown = computed(() => this.streamers().slice(0, MAX_NAMES));
  protected readonly hidden = computed(() => this.streamers().length - this.shown().length);
  /** Nothing before the first login. */
  protected readonly total = computed(() => {
    const known = this.streamers().flatMap(({ points }) => points ?? []);
    return known.length > 0 ? formatNumber(sum(known)) : '';
  });
  protected readonly today = computed(() => sum(this.streamers().map(({ today }) => today)));
}
