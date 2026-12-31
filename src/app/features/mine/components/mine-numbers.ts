import { Component, computed, input } from '@angular/core';
import { Ranking } from '../../../shared/components/ranking';
import { t } from '../../../shared/i18n/i18n';
import type { Mine } from '../../../shared/mine.service';
import { formatChange, formatNumber, formatShort } from '../../../shared/numbers';

const formatFactor = (value: number) => `×${formatNumber(Math.round(value * 100) / 100)}`;

/** What makes the helpers fast, and everything that was ever dug up. */
@Component({
  selector: 'app-mine-numbers',
  imports: [Ranking],
  host: { class: 'grid gap-x-8 gap-y-5 p-4 sm:grid-cols-2' },
  template: `
    @if (helpers().length > 1) {
      <app-ranking
        class="sm:col-span-2"
        [title]="t().mine.numbers.whoDigs"
        [hint]="t().mine.numbers.perSecond"
        [rows]="helpers()"
        [format]="formatShort"
      />
    }
    @for (group of groups(); track group.title) {
      <section>
        <h3 class="text-sm font-semibold">{{ group.title }}</h3>
        <dl class="mt-2 space-y-1.5 text-sm">
          @for (row of group.rows; track row[0]) {
            <div class="flex justify-between gap-3">
              <dt class="text-muted">{{ row[0] }}</dt>
              <dd class="font-medium tabular-nums">{{ row[1] }}</dd>
            </div>
          }
        </dl>
      </section>
    }
  `,
})
export class MineNumbers {
  protected readonly t = t;
  protected readonly formatShort = formatShort;
  readonly mine = input.required<Mine>();
  protected readonly helpers = computed(() =>
    this.mine()
      .helpers.filter(({ count }) => count > 0)
      .map(({ helper, count, per_second }) => ({
        label: `${count} × ${t().mine.names[helper]}`,
        value: per_second,
      })),
  );
  protected readonly groups = computed(() => {
    const texts = t().mine.numbers;
    const { stats, factors, record, helpers, hit_power, critical, combo } = this.mine();
    const { coin_parts, coins_wait_hours, finds } = this.mine();
    return [
      {
        title: texts.coins,
        rows: [
          [texts.always, formatChange(coin_parts.base)],
          [texts.byStars, formatChange(coin_parts.stars)],
          [texts.byRaise, formatChange(coin_parts.raise)],
          [texts.waits, texts.hours(coins_wait_hours)],
          [texts.found, texts.of(finds.limit - finds.left, finds.limit)],
        ],
      },
      {
        title: texts.now,
        rows: [
          [texts.hit, formatShort(hit_power)],
          [texts.critical, texts.everyHit(formatShort(hit_power * critical), combo)],
          [texts.helpers, formatNumber(helpers.reduce((sum, { count }) => sum + count, 0))],
          [texts.byStars, formatFactor(factors.stars)],
          [texts.byBots, formatFactor(factors.bots)],
          [texts.byTraining, formatFactor(factors.training)],
        ],
      },
      {
        title: texts.ever,
        rows: [
          [texts.gold, formatShort(stats.gold)],
          [texts.opened, formatNumber(stats.opened)],
          [texts.bosses, formatNumber(stats.bosses)],
          [texts.record, formatNumber(record)],
          [texts.hits, formatNumber(stats.hits)],
          [texts.drops, formatNumber(stats.drops)],
          [texts.mines, formatNumber(stats.mines)],
        ],
      },
    ];
  });
}
