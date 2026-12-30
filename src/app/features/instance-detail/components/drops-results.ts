import { Component, computed, input, signal } from '@angular/core';
import { BarChart } from '../../../shared/components/bar-chart';
import { Button } from '../../../shared/components/button';
import { KeyFigures } from '../../../shared/components/key-figures';
import { Ranking } from '../../../shared/components/ranking';
import { Sprite } from '../../../shared/components/sprite';
import { formatDate } from '../../../shared/dates';
import { t } from '../../../shared/i18n/i18n';
import type { Instance } from '../../../shared/miner-types';
import { formatNumber } from '../../../shared/numbers';
import { countBy, countSince, recentMonths } from '../../../shared/periods';
import { injectDrops } from '../../../shared/results';
import { SortHeader } from '../../../shared/components/sort-header';
import { TableSort, timeOf } from '../../../shared/table-sort';

const INITIAL_COUNT = 10;

/** The drops that a miner has claimed. */
@Component({
  selector: 'app-drops-results',
  imports: [BarChart, Button, KeyFigures, Ranking, SortHeader, Sprite],
  host: { class: 'block space-y-6 empty:hidden' },
  template: `
    @if (drops.error()) {
      <p class="text-sm text-bad" role="alert">{{ drops.error() }}</p>
    }
    @if (all().length > 0) {
      @if (!alongside()) {
        <div class="report">
          <app-key-figures [figures]="figures()" />
          <div class="chart-row">
            <app-bar-chart class="p-4" [title]="t().drops.perMonth" [bars]="months()" />
            <app-ranking class="p-4" [title]="t().drops.perGame" [rows]="games()" />
          </div>
        </div>
      }
      <div class="panel overflow-hidden">
        <h2 class="panel-title p-4">{{ t().drops.claimed }}</h2>
        <table class="data-table">
          <thead>
            <tr>
              <th scope="col" appSort="reward" [sort]="sort" text>{{ t().drops.reward }}</th>
              <th scope="col" appSort="game" [sort]="sort" text>{{ t().drops.game }}</th>
              <th scope="col" appSort="campaign" [sort]="sort" text>{{ t().drops.campaign }}</th>
              <th scope="col" class="number" appSort="date" [sort]="sort">{{ t().drops.date }}</th>
            </tr>
          </thead>
          <tbody>
            @for (drop of visible(); track $index) {
              <tr>
                <td class="font-medium">{{ drop.reward }}</td>
                <td [attr.data-label]="t().drops.game">{{ drop.game || '-' }}</td>
                <td class="text-muted" [attr.data-label]="t().drops.campaign">
                  {{ drop.campaign || '-' }}
                </td>
                <td class="number whitespace-nowrap" [attr.data-label]="t().drops.date">
                  {{ formatDate(drop.claimed_at) }}
                </td>
              </tr>
            }
          </tbody>
        </table>
        @if (visible().length < all().length) {
          <div class="border-t border-line p-4">
            <app-button variant="secondary" (click)="showsAll.set(true)">{{
              t().games.showAll(all().length)
            }}</app-button>
          </div>
        }
      </div>
    } @else if (drops.value() && !alongside()) {
      <p class="flex items-center gap-3 text-sm text-muted">
        <app-sprite name="ghost" class="size-12" />
        {{ t().drops.empty }}
      </p>
    }
  `,
})
export class DropsResults {
  protected readonly t = t;
  protected readonly formatDate = formatDate;
  readonly instance = input.required<Instance>();
  /** For a bot that collects something else first. Only the table, and nothing without drops. */
  readonly alongside = input<boolean | undefined>(false);

  protected readonly drops = injectDrops(computed(() => this.instance().id));
  protected readonly all = computed(() => this.drops.value() ?? []);
  protected readonly showsAll = signal(false);
  protected readonly sort = new TableSort<ReturnType<typeof this.all>[number]>({
    reward: ({ reward }) => reward,
    game: ({ game }) => game || null,
    campaign: ({ campaign }) => campaign || null,
    date: ({ claimed_at }) => timeOf(claimed_at),
  });
  protected readonly visible = computed(() => {
    const sorted = this.sort.apply(this.all());
    return this.showsAll() ? sorted : sorted.slice(0, INITIAL_COUNT);
  });
  private readonly times = computed(() => this.all().map(({ claimed_at }) => claimed_at));
  protected readonly months = computed(() => recentMonths(this.times()));
  protected readonly games = computed(() =>
    // Some bots do not know the game.
    countBy(this.all().flatMap(({ game }) => game || [])).map(([label, value]) => ({
      label,
      value,
    })),
  );
  protected readonly figures = computed(() => [
    { label: t().results.sevenDays, value: formatNumber(countSince(this.times(), 7)) },
    { label: t().results.thirtyDays, value: formatNumber(countSince(this.times(), 30)) },
    {
      label: t().drops.games,
      value: formatNumber(this.games().length),
    },
  ]);
}
