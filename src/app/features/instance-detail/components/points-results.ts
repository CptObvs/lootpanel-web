import { Component, computed, input } from '@angular/core';
import { BarChart } from '../../../shared/components/bar-chart';
import { KeyFigures } from '../../../shared/components/key-figures';
import { t } from '../../../shared/i18n/i18n';
import type { Instance, StreamerPoints } from '../../../shared/miner-types';
import { formatChange, formatNumber, sum } from '../../../shared/numbers';
import { formatDay } from '../../../shared/periods';
import { injectPoints } from '../../../shared/results';
import { StreamerList } from './streamer-list';

/** The streamers of a points miner and what it has collected there. */
@Component({
  selector: 'app-points-results',
  imports: [BarChart, KeyFigures, StreamerList],
  host: { class: 'block space-y-6' },
  template: `
    <app-key-figures [figures]="figures()" />
    @if (points.error()) {
      <p class="text-sm text-bad" role="alert">{{ points.error() }}</p>
    }

    <app-streamer-list [instance]="instance()" [streamers]="streamers()" />

    <div
      class="grid gap-6 empty:hidden"
      [class.lg:grid-cols-[1fr_15rem]]="hasChart() && earned().length > 0"
    >
      @if (hasChart()) {
        <app-bar-chart
          class="panel p-4"
          [title]="t().results.pointsPerDay"
          [bars]="days()"
          [format]="formatChange"
        />
      }
      @if (earned().length > 0) {
        <section class="panel p-4">
          <h2 class="panel-title">{{ t().results.earned }}</h2>
          <p class="text-xs text-muted">{{ t().results.sinceStart }}</p>
          <dl class="mt-3 space-y-2 text-sm tabular-nums">
            @for (entry of earned(); track entry.source) {
              <div class="flex justify-between gap-3">
                <dt class="text-muted">{{ t().results.sources[entry.source] }}</dt>
                <dd class="font-medium">{{ formatChange(entry.points) }}</dd>
              </div>
            }
          </dl>
        </section>
      }
    </div>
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
  protected readonly days = computed(() =>
    (this.points.value()?.days ?? []).map(({ day, change }) => ({
      label: formatDay(day),
      value: change,
    })),
  );
  protected readonly hasChart = computed(() => this.days().some(({ value }) => value !== 0));
  protected readonly earned = computed(() => this.points.value()?.earned ?? []);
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
