import { Component, computed, input } from '@angular/core';
import { sinceFirstValue } from '../../../shared/bars';
import { BarChart } from '../../../shared/components/bar-chart';
import { KeyFigures } from '../../../shared/components/key-figures';
import { Ranking } from '../../../shared/components/ranking';
import { type Messages, t } from '../../../shared/i18n/i18n';
import type { Instance, StreamerPoints } from '../../../shared/miner-types';
import { formatChange, sum } from '../../../shared/numbers';
import { bestOf } from '../../../shared/periods';
import { injectPoints, pointsByDay } from '../../../shared/results';
import type { SpriteName } from '../../../shared/sprites';
import { PointsGoals } from './points-goals';
import { StreamerList } from './streamer-list';

const SOURCE_SPRITES: Record<keyof Messages['results']['sources'], SpriteName> = {
  watching: 'points',
  bonus: 'chest',
  streak: 'ember',
  weekly: 'star',
  raid: 'megaphone',
  prediction: 'dice',
  other: 'sack',
};

/** The streamers of a points miner and what it has collected there. */
@Component({
  selector: 'app-points-results',
  imports: [BarChart, KeyFigures, PointsGoals, Ranking, StreamerList],
  host: { class: 'block space-y-6' },
  template: `
    @if (points.error()) {
      <p class="text-sm text-bad" role="alert">{{ points.error() }}</p>
    }

    <div class="report empty:hidden">
      @if (hasPoints()) {
        <app-key-figures [figures]="figures()" />
      }
      @if (hasChart() || earned().length > 0) {
        <div [class.chart-row]="hasChart() && earned().length > 0">
          @if (hasChart()) {
            <app-bar-chart
              class="p-4"
              [title]="t().results.pointsPerDay"
              [bars]="days()"
              [format]="formatChange"
            />
          }
          @if (earned().length > 0) {
            <app-ranking
              class="p-4"
              [title]="t().results.earned"
              [hint]="t().results.sinceStart"
              [rows]="earned()"
              [format]="formatChange"
            />
          }
        </div>
      }
    </div>

    @if (hasPoints()) {
      <app-points-goals
        [botId]="instance().id"
        [streamers]="streamers()"
        (changed)="points.reload()"
      />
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
        known.get(name) ?? {
          name,
          online: false,
          points: null,
          today: 0,
          days: [],
          missing: false,
          goal: null,
        },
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
      sprite: SOURCE_SPRITES[source],
    })),
  );
  protected readonly figures = computed(() => {
    const days = pointsByDay(this.points.value());
    const week = (end?: number) =>
      formatChange(
        sum(
          days
            .slice(0, end)
            .slice(-7)
            .map(({ value }) => value),
        ),
      );
    const best = bestOf(days);
    return [
      {
        label: t().results.sevenDays,
        value: week(),
        note: t().results.weekBefore(week(-7)),
      },
      {
        label: t().results.thirtyDays,
        value: formatChange(sum(days.map(({ value }) => value))),
      },
      ...(best
        ? [{ label: t().results.bestDay, value: formatChange(best.value), note: best.label }]
        : []),
    ];
  });
}
