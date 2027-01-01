import { Component, computed, input } from '@angular/core';
import type { Casino } from '../../../shared/casino.service';
import { BarChart } from '../../../shared/components/bar-chart';
import { Ranking } from '../../../shared/components/ranking';
import { UserName } from '../../../shared/components/user-name';
import { t } from '../../../shared/i18n/i18n';
import { formatChange, formatNumber, sum } from '../../../shared/numbers';
import type { SpriteName } from '../../../shared/sprites';
import { calendarOf, formatDay } from '../../../shared/periods';

type Change = Casino['changes'][number];

/** What belongs together for the user. */
const GROUPS = {
  bots: 'bots',
  saving: 'bots',
  loot: 'loot',
  chest: 'daily',
  playing: 'daily',
  acid_mine: 'mine',
  mine: 'mine',
  mine_reward: 'mine',
  mine_find: 'mine',
  shared: 'mine',
  sales: 'others',
  gift: 'others',
  roulette: 'casino',
  blackjack: 'casino',
  shop: 'shop',
  shared_help: 'shaft',
} as const satisfies Record<Change['source'], string>;
type Group = (typeof GROUPS)[Change['source']];

const EARNED: Group[] = ['bots', 'loot', 'daily', 'mine', 'others'];
const SPENT: Group[] = ['casino', 'shop', 'shaft'];
const SPRITES: Record<Group, SpriteName> = {
  bots: 'robot',
  loot: 'parachute',
  daily: 'chest',
  mine: 'nugget',
  others: 'heart',
  casino: 'dice',
  shop: 'ticket',
  shaft: 'pickaxe',
};
const DAYS = 30;
/** At least as long as the days. */
const WEEKS = 6;

/** Where the coins come from, and the biggest wins of all. */
@Component({
  selector: 'app-coin-panel',
  imports: [BarChart, Ranking, UserName],
  host: { class: 'panel block' },
  template: `
    @if (casino().changes.length > 0) {
      <div class="space-y-5 border-b border-line p-4">
        <app-bar-chart small [title]="t().casino.perDay" [bars]="days()" [format]="formatChange" />
        <app-ranking
          [title]="t().casino.earned(formatNumber(total()))"
          [hint]="t().results.thirtyDays"
          [rows]="earned()"
          [format]="formatChange"
        />
        <p class="flex flex-wrap gap-x-4 text-xs text-muted tabular-nums empty:hidden">
          @for (item of spent(); track item.label) {
            <span>{{ item.label }} {{ formatChange(item.value) }}</span>
          }
        </p>
      </div>
    }
    <details class="group text-sm">
      <summary class="cursor-pointer p-4 font-medium">{{ t().casino.howTo }}</summary>
      <ul class="space-y-1.5 px-4 pb-4 text-muted">
        @for (way of t().casino.ways; track way) {
          <li>{{ way }}</li>
        }
      </ul>
    </details>
    @if (casino().wins.length > 0) {
      <div class="border-t border-line p-4">
        <h3 class="text-xs text-muted">{{ t().casino.bigWins }}</h3>
        <ol class="mt-2 space-y-1.5 text-sm">
          @for (win of casino().wins; track $index) {
            <li class="flex items-center gap-2">
              <app-user-name class="font-medium" [user]="win" />
              <span class="ml-auto shrink-0 text-xs text-muted">{{
                t().casino.games[win.game]
              }}</span>
              <span class="shrink-0 tabular-nums">{{ formatChange(win.amount) }}</span>
            </li>
          }
        </ol>
      </div>
    }
  `,
})
export class CoinPanel {
  protected readonly t = t;
  protected readonly formatChange = formatChange;
  protected readonly formatNumber = formatNumber;
  readonly casino = input.required<Casino>();
  protected readonly earned = computed(() => this.rowsOf(EARNED));
  protected readonly spent = computed(() => this.rowsOf(SPENT));
  protected readonly total = computed(() => sum(this.earned().map(({ value }) => value)));
  protected readonly days = computed(() => {
    const changes = this.casino().changes.filter(({ source }) => EARNED.includes(GROUPS[source]));
    return calendarOf([], WEEKS)
      .slice(-DAYS)
      .map(({ day }) => ({
        label: formatDay(day),
        value: sum(changes.filter((change) => change.day === day).map(({ amount }) => amount)),
      }));
  });

  private rowsOf(groups: Group[]) {
    return groups
      .map((group) => ({
        label: t().casino.groups[group],
        sprite: SPRITES[group],
        value: sum(
          this.casino()
            .changes.filter(({ source }) => GROUPS[source] === group)
            .map(({ amount }) => amount),
        ),
      }))
      .filter(({ value }) => value !== 0);
  }
}
