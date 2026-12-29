import { Component, computed, input } from '@angular/core';
import { sinceFirstValue } from '../../../shared/bars';
import { BarChart } from '../../../shared/components/bar-chart';
import { KeyFigures } from '../../../shared/components/key-figures';
import { Ranking } from '../../../shared/components/ranking';
import { t } from '../../../shared/i18n/i18n';
import type { Instance, StreamerPoints } from '../../../shared/miner-types';
import { formatChange, formatNumber, sum } from '../../../shared/numbers';
import { injectPoints, pointsByDay } from '../../../shared/results';
import { StreamerList } from './streamer-list';

/** The streamers of a points miner and what it has collected there. */
@Component({
  selector: 'app-points-results',
  imports: [BarChart, KeyFigures, Ranking, StreamerList],
  host: { class: 'block space-y-6' },
  template: `
    @if (hasPoints()) {
      <app-key-figures [figures]="figures()" />
    }
    @if (points.error()) {
      <p class="text-sm text-bad" role="alert">{{ points.error() }}</p>
    }

    @if (hasChart() || earned().length > 0) {
      <div [class.chart-row]="hasChart() && earned().length > 0">
        @if (hasChart()) {
          <app-bar-chart
            class="panel p-4"
            [title]="t().results.pointsPerDay"
            [bars]="days()"
            [format]="formatChange"
          />
        }
        @if (earned().length > 0) {
          <app-ranking
            class="panel p-4"
            [title]="t().results.earned"
            [hint]="t().results.sinceStart"
            [rows]="earned()"
            [format]="formatChange"
          />
        }
      </div>
    }

    <app-streamer-list [instance]="instance()" [streamers]="streamers()" />
  `,
})
export class PointsResults {
  protected readonly t = t;
  protected readonly formatChange = formatChange;
  readonly instance = input.required<Instance>();

  protected readonly points = injectPoints(computed(() => this.instance().id));
  /** The list of the instance, because it shows changes at once. */
  protected readonly streamers = computed(() => {
    const known = new Map(this.points.value()?.streamers.map((entry) => [entry.name, entry]));
    return this.instance().streamers.map(
      (name): StreamerPoints =>
        known.get(name) ?? { name, online: false, points: null, today: 0, last_seven_days: 0 },
    );
  });
  protected readonly days = computed(() => sinceFirstValue(pointsByDay(this.points.value())));
  protected readonly hasChart = computed(() => this.days().some(({ value }) => value !== 0));
  /** Before the first login there are none. */
  protected readonly hasPoints = computed(
    () => this.hasChart() || this.streamers().some(({ points }) => points !== null),
  );
  protected readonly earned = computed(() =>
    (this.points.value()?.earned ?? []).map(({ source, points }) => ({
      label: t().results.sources[source],
      value: points,
    })),
  );
  protected readonly figures = computed(() => {
    const streamers = this.streamers();
    const known = streamers.flatMap(({ points }) => points ?? []);
    return [
      { label: t().twitch.points, value: known.length > 0 ? formatNumber(sum(known)) : '–' },
      {
        label: t().results.todayTitle,
        value: formatChange(sum(streamers.map(({ today }) => today))),
      },
      {
        label: t().results.sevenDays,
        value: formatChange(sum(streamers.map(({ last_seven_days }) => last_seven_days))),
      },
      {
        label: t().results.thirtyDays,
        value: formatChange(sum(this.days().map(({ value }) => value))),
      },
    ];
  });
}
