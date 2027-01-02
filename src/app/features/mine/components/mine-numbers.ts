import { Component, computed, input } from '@angular/core';
import { Ranking, type RankingRow } from '../../../shared/components/ranking';
import { Sprite } from '../../../shared/components/sprite';
import { t } from '../../../shared/i18n/i18n';
import type { Mine } from '../../../shared/mine.service';
import { formatChange, formatFactor, formatNumber, formatShort } from '../../../shared/numbers';
import type { SpriteName } from '../../../shared/sprites';
import { MineMeter } from './mine-meter';

interface Tile {
  sprite: SpriteName;
  value: string;
  label: string;
}

/** What makes the helpers fast, and everything that was ever dug up. */
@Component({
  selector: 'app-mine-numbers',
  imports: [MineMeter, Ranking, Sprite],
  host: { class: 'block divide-y divide-line' },
  template: `
    <div class="grid gap-x-8 gap-y-6 p-4 sm:grid-cols-2">
      @if (helpers().length > 0) {
        <app-ranking
          [title]="t().mine.numbers.whoDigs"
          [hint]="t().mine.numbers.perSecond"
          [rows]="helpers()"
          [format]="formatShort"
        />
      }
      <div>
        <app-ranking
          [title]="t().mine.numbers.coins"
          [hint]="t().mine.numbers.waits(mine().coins_wait_hours)"
          [rows]="coins()"
          [format]="formatChange"
        />
        @let finds = mine().finds;
        <app-mine-meter
          class="mt-4"
          sprite="parachute"
          [label]="t().mine.numbers.found"
          [value]="t().mine.numbers.of(finds.limit - finds.left, finds.limit)"
          [share]="(finds.limit - finds.left) / finds.limit"
        />
      </div>
    </div>
    @for (group of groups(); track group.title) {
      <section class="p-4">
        <h3 class="panel-title">{{ group.title }}</h3>
        <ul class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          @for (tile of group.tiles; track tile.label) {
            <li class="flex min-w-0 items-center gap-2.5 rounded-md bg-canvas p-2 shadow-groove">
              <app-sprite class="size-7 shrink-0" [name]="tile.sprite" />
              <p class="min-w-0 text-xs leading-4 text-muted">
                <span class="block text-sm font-semibold text-ink tabular-nums">{{
                  tile.value
                }}</span>
                {{ tile.label }}
              </p>
            </li>
          }
        </ul>
      </section>
    }
  `,
})
export class MineNumbers {
  protected readonly t = t;
  protected readonly formatShort = formatShort;
  protected readonly formatChange = formatChange;
  readonly mine = input.required<Mine>();
  protected readonly helpers = computed(() =>
    this.mine()
      .helpers.filter(({ count }) => count > 0)
      .map(({ helper, count, per_second }) => ({
        label: `${count} × ${t().mine.names[helper]}`,
        value: per_second,
        sprite: helper,
      })),
  );
  protected readonly coins = computed(() => {
    const texts = t().mine.numbers;
    const { base, stars, raise } = this.mine().coin_parts;
    const rows: RankingRow[] = [
      { sprite: 'coin', label: texts.always, value: base },
      { sprite: 'star', label: texts.stars, value: stars },
      { sprite: 'sack', label: texts.raise, value: raise },
    ];
    return rows.filter(({ value }) => value > 0);
  });
  protected readonly groups = computed((): { title: string; tiles: Tile[] }[] => {
    const texts = t().mine.numbers;
    const { stats, factors, record, tool, hit_power, critical, combo } = this.mine();
    const boosts: [SpriteName, string, number][] = [
      ['star', texts.stars, factors.stars],
      ['cart', texts.newMines, factors.mines],
      ['robot', texts.bots, factors.bots],
      ['mole', texts.training, factors.training],
      ['heart', texts.team, factors.team],
      ['amulet', texts.relics, factors.relics],
      ['flag', texts.goals, factors.goals],
    ];
    return [
      {
        title: texts.now,
        tiles: [
          { sprite: tool, value: formatShort(hit_power), label: texts.hit },
          {
            sprite: 'dice',
            value: formatShort(hit_power * critical),
            label: texts.everyHit(combo),
          },
          // What changes nothing yet is not worth a look.
          ...boosts
            .filter(([, , factor]) => factor > 1)
            .map(([sprite, label, factor]) => ({ sprite, label, value: formatFactor(factor) })),
        ],
      },
      {
        title: texts.ever,
        tiles: [
          { sprite: 'nugget', value: formatShort(stats.gold), label: texts.gold },
          { sprite: 'chest', value: formatNumber(stats.opened), label: texts.opened },
          { sprite: 'crown', value: formatNumber(stats.bosses), label: texts.bosses },
          { sprite: 'flag', value: formatNumber(record), label: texts.record },
          { sprite: 'fist', value: formatNumber(stats.hits), label: texts.hits },
          { sprite: 'parachute', value: formatNumber(stats.drops), label: texts.drops },
          { sprite: 'cart', value: formatNumber(stats.mines), label: texts.mines },
        ],
      },
    ];
  });
}
