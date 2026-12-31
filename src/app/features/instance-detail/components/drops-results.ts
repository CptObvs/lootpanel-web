import { Component, computed, input, signal } from '@angular/core';
import { Button } from '../../../shared/components/button';
import { DropCalendar } from '../../../shared/components/drop-calendar';
import { KeyFigures } from '../../../shared/components/key-figures';
import { Ranking } from '../../../shared/components/ranking';
import { Sprite } from '../../../shared/components/sprite';
import { formatDate } from '../../../shared/dates';
import { t } from '../../../shared/i18n/i18n';
import type { Instance } from '../../../shared/miner-types';
import { formatNumber } from '../../../shared/numbers';
import { bestOf, countBy, countSince, dailyOfYear } from '../../../shared/periods';
import { injectDrops } from '../../../shared/results';
import { SortHeader } from '../../../shared/components/sort-header';
import { TableSort, timeOf } from '../../../shared/table-sort';

const INITIAL_COUNT = 10;

/** The drops that a miner has claimed. */
@Component({
  selector: 'app-drops-results',
  imports: [Button, DropCalendar, KeyFigures, Ranking, SortHeader, Sprite],
  host: { class: 'block space-y-6 empty:hidden' },
  template: `
    @if (drops.error()) {
      <p class="text-sm text-bad" role="alert">{{ drops.error() }}</p>
    }
    @if (instance().unlinked_games.length > 0) {
      <p class="text-sm">
        {{ t().drops.unlinked(instance().unlinked_games.join(', ')) }}
        <a
          href="https://www.twitch.tv/drops/campaigns"
          target="_blank"
          rel="noopener noreferrer"
          class="link"
          >{{ t().drops.link }}</a
        >
      </p>
    }
    @if (instance().drops_outlook; as outlook) {
      <p class="text-sm">
        {{ t().drops.nothing(outlook.chosen.join(', ')) }}
        @if (outlook.suggestions.length > 0) {
          <span class="text-muted">{{ t().drops.elsewhere(outlook.suggestions.join(', ')) }}</span>
        }
      </p>
    }
    @if (all().length > 0) {
      @if (!alongside()) {
        <div class="report">
          <app-key-figures [figures]="figures()" />
          <div class="chart-row">
            <app-drop-calendar class="p-4" [times]="times()" />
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
  protected readonly times = computed(() => this.all().map(({ claimed_at }) => claimed_at));
  protected readonly games = computed(() =>
    // Some bots do not know the game.
    countBy(this.all().flatMap(({ game }) => game || [])).map(([label, value]) => ({
      label,
      value,
    })),
  );
  protected readonly figures = computed(() => {
    const recent = countSince(this.times(), 30);
    const before = countSince(this.times(), 60) - recent;
    const best = bestOf(dailyOfYear(this.times()));
    return [
      {
        label: t().results.thirtyDays,
        value: formatNumber(recent),
        note: t().results.monthBefore(formatNumber(before)),
      },
      { label: t().drops.games, value: formatNumber(this.games().length) },
      // One drop is nothing special.
      ...(best && best.value > 1
        ? [{ label: t().results.bestDay, value: formatNumber(best.value), note: best.label }]
        : []),
    ];
  });
}
