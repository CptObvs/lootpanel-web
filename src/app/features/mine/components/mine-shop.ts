import { Component, computed, inject, input, signal } from '@angular/core';
import { Sprite } from '../../../shared/components/sprite';
import { burst } from '../../../shared/effects';
import { t } from '../../../shared/i18n/i18n';
import type { Mine, MineHelper } from '../../../shared/mine.service';
import { formatShort } from '../../../shared/numbers';
import { ToastService } from '../../../shared/toast.service';
import { MineGame } from '../mine-game';
import {
  bestBuy,
  mostFor,
  rankColor,
  shareOfMilestone,
  TALENT_AMOUNTS,
  TALENT_LEVELS,
  TOOLS,
  visibleHelpers,
} from '../mine-look';
import { GoldButton } from './gold-button';

/** What gold buys: the path of tools, and helpers. */
@Component({
  selector: 'app-mine-shop',
  imports: [GoldButton, Sprite],
  host: { class: 'panel block' },
  template: `
    <section class="p-4">
      <h2 class="panel-title">{{ t().mine.tool }}</h2>
      <ol class="mt-3 flex items-center">
        @for (tool of tools; track tool) {
          @let isDone = $index <= owned();
          @if ($index > 0) {
            <li
              class="h-1 min-w-1 flex-1"
              [class]="isDone ? 'bg-accent' : 'bg-line'"
              aria-hidden="true"
            ></li>
          }
          <li
            class="grid size-9 shrink-0 place-items-center rounded-md border-2"
            [class]="
              $index === owned()
                ? 'border-accent-edge bg-accent/25'
                : isDone
                  ? 'border-accent-edge'
                  : 'border-line bg-canvas'
            "
            [attr.aria-current]="$index === owned() ? 'step' : null"
          >
            <app-sprite class="size-6" [class.mine-unknown]="$index > owned() + 1" [name]="tool" />
            <span class="sr-only">{{ $index > owned() + 1 ? '?' : t().mine.tools[tool] }}</span>
          </li>
        }
      </ol>
      <div class="mt-3 flex items-start gap-3">
        <div class="min-w-0 flex-1 text-sm">
          <p class="font-semibold">{{ nextTool() }}</p>
          @if (mine().next_tool.level > 0) {
            <p class="text-xs text-good">{{ t().mine.twiceAsStrong }}</p>
          }
          <p class="text-xs text-muted tabular-nums">
            {{ t().mine.perHit(formatShort(mine().hit_power)) }}
          </p>
        </div>
        <app-gold-button
          [name]="t().mine.buy(nextTool())"
          [price]="mine().next_tool.price"
          [gold]="game.gold()"
          (click)="buyTool($event)"
        />
      </div>
    </section>
    <section class="border-t border-line">
      <div class="flex items-center justify-between gap-3 p-4 pb-2">
        <h2 class="panel-title">{{ t().mine.helpers }}</h2>
        <div class="segments" role="group" [attr.aria-label]="t().mine.amount">
          @for (option of amounts; track option) {
            <button
              type="button"
              [attr.aria-pressed]="amount() === option"
              (click)="amount.set(option)"
            >
              {{ option === 'max' ? t().mine.most : '×' + option }}
            </button>
          }
          @if (learners().length > 0) {
            <button
              type="button"
              class="relative"
              [attr.aria-pressed]="isTeaching()"
              (click)="amount.set('talents')"
            >
              {{ t().mine.talentsTitle }}
              @if (canTeach() && !isTeaching()) {
                <i class="absolute top-0.5 right-0.5 size-2 rounded-full bg-accent-edge"></i>
              }
            </button>
          }
        </div>
      </div>
      @if (isTeaching()) {
        <ul class="pb-2">
          @for (helper of learners(); track helper.helper) {
            @let talent = t().mine.talents[helper.helper];
            <li class="flex items-start gap-3 px-4 py-2">
              <span
                class="relative grid size-11 shrink-0 place-items-center rounded-md bg-canvas shadow-groove"
              >
                <app-sprite class="size-8" [name]="helper.helper" />
                @if (helper.rank > 0) {
                  <span class="mine-count mine-rank" [style.--rank]="rankColor(helper.rank)">{{
                    helper.rank
                  }}</span>
                }
              </span>
              <div class="min-w-0 flex-1">
                @if (helper.talent < levels.length) {
                  <p class="truncate text-sm font-semibold">{{ talent.name }}</p>
                  <p class="text-xs text-muted">{{ talent.text(amountOf(helper)) }}</p>
                  <p class="mt-1 flex gap-1">
                    <span class="sr-only">{{ t().mine.level(helper.talent, levels.length) }}</span>
                    @for (level of levels; track level) {
                      <i
                        class="h-1.5 w-4 rounded-sm"
                        [class]="level <= helper.talent ? 'bg-accent-edge' : 'bg-line'"
                      ></i>
                    }
                  </p>
                } @else {
                  <p class="truncate text-sm font-semibold">{{ t().mine.names[helper.helper] }}</p>
                  <p class="text-xs text-muted">{{ t().mine.rank(helper.rank + 1) }}</p>
                  <p class="text-xs font-semibold text-good tabular-nums">
                    +{{ t().mine.perSecond(formatShort(helper.per_second)) }}
                  </p>
                }
              </div>
              <app-gold-button
                [name]="
                  t().mine.buy(
                    helper.talent < levels.length ? talent.name : t().mine.rank(helper.rank + 1)
                  )
                "
                [price]="helper.talent_price"
                [gold]="game.gold()"
                (click)="teach(helper, $event)"
              />
            </li>
          }
        </ul>
      } @else {
        <ul class="pb-2">
          @for (helper of shown(); track helper.helper) {
            @let order = orderOf(helper);
            <li class="flex items-start gap-3 px-4 py-2">
              <span
                class="relative grid size-11 shrink-0 place-items-center rounded-md bg-canvas shadow-groove"
              >
                <app-sprite class="size-8" [name]="helper.helper" />
                @if (helper.count > 0) {
                  <span class="mine-count">{{ helper.count }}</span>
                }
              </span>
              <div class="min-w-0 flex-1">
                <p class="flex items-center gap-2 text-sm font-semibold">
                  <span class="truncate">{{ t().mine.names[helper.helper] }}</span>
                  @if (helper.helper === best()) {
                    <span
                      class="rounded bg-accent px-1.5 text-[0.6875rem] leading-4.5 text-on-accent"
                      [title]="t().mine.bestHint"
                      >{{ t().mine.bestBuy }}</span
                    >
                  }
                </p>
                <p class="flex flex-wrap gap-x-2 text-xs tabular-nums">
                  @if (helper.count > 0) {
                    <span class="text-muted">{{
                      t().mine.perSecond(formatShort(helper.per_second))
                    }}</span>
                  }
                  @if (amount() === 'max') {
                    <span class="font-semibold text-good">+{{ order.count }}</span>
                  } @else {
                    <span class="font-semibold text-good" [title]="t().mine.gainHint"
                      >+{{ t().mine.perSecond(formatShort(gainOf(helper))) }}</span
                    >
                  }
                </p>
                @let milestone = helper.next_milestone;
                @if (helper.count > 0) {
                  <p
                    class="mt-1 flex items-center gap-2 text-xs text-muted tabular-nums"
                    [title]="t().mine.milestone(milestone)"
                  >
                    <span class="progress h-1.5 flex-1" aria-hidden="true">
                      <span
                        class="block h-full bg-accent"
                        [style.width.%]="shareOfMilestone(helper.count, milestone) * 100"
                      ></span>
                    </span>
                    <span aria-hidden="true">{{ t().mine.twiceAt(milestone) }}</span>
                    <span class="sr-only">{{ t().mine.milestone(milestone) }}</span>
                  </p>
                }
              </div>
              <app-gold-button
                [name]="t().mine.hire(t().mine.names[helper.helper], order.count)"
                [price]="order.price"
                [gold]="game.gold()"
                (click)="hire(helper, $event)"
              />
            </li>
          }
          @if (hidden(); as next) {
            <li class="flex items-center gap-3 px-4 py-2 text-sm text-muted">
              <span
                class="grid size-11 shrink-0 place-items-center rounded-md bg-canvas shadow-groove"
              >
                <app-sprite class="mine-unknown size-8" [name]="next.helper" />
              </span>
              {{ t().mine.unknown(t().mine.names[last()]) }}
            </li>
          }
        </ul>
      }
      @let size = mine().next_team;
      @if (learners().length > 1) {
        <div class="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-line px-4 py-3">
          <p class="text-xs text-muted">{{ t().mine.team(size) }}</p>
          <p class="flex gap-1" aria-hidden="true">
            @for (helper of mine().helpers; track helper.helper) {
              <app-sprite
                class="size-5"
                [class.mine-unknown]="helper.count < size"
                [name]="helper.helper"
              />
            }
          </p>
        </div>
      }
      @if (percent() > 0) {
        <p class="flex items-center gap-2 border-t border-line px-4 py-3 text-xs text-muted">
          <app-sprite class="size-5 shrink-0" name="robot" />
          {{ t().mine.bots(mine().bots, percent()) }}
        </p>
      }
    </section>
  `,
})
export class MineShop {
  protected readonly t = t;
  protected readonly formatShort = formatShort;
  protected readonly shareOfMilestone = shareOfMilestone;
  protected readonly rankColor = rankColor;
  protected readonly tools = TOOLS;
  protected readonly amounts = [1, 10, 'max'] as const;
  /** How many to hire, or what they can learn. */
  protected readonly amount = signal<1 | 10 | 'max' | 'talents'>(1);
  protected readonly isTeaching = computed(() => this.amount() === 'talents');
  protected readonly levels = Array.from({ length: TALENT_LEVELS }, (_, level) => level + 1);
  protected readonly game = inject(MineGame);
  private readonly toast = inject(ToastService);
  readonly mine = input.required<Mine>();

  /** How much faster the bots make the helpers. */
  protected readonly percent = computed(() => Math.round((this.mine().factors.bots - 1) * 100));
  protected readonly owned = computed(() => TOOLS.indexOf(this.mine().tool));
  protected readonly shown = computed(() => visibleHelpers(this.mine().helpers));
  protected readonly hidden = computed(() => this.mine().helpers[this.shown().length]);
  /** Only worth a hint if there is a choice. */
  protected readonly best = computed(() =>
    this.shown().length > 1 ? bestBuy(this.shown()) : undefined,
  );
  protected readonly last = computed(() => this.shown().at(-1)!.helper);

  protected readonly learners = computed(() =>
    this.mine().helpers.filter(({ count }) => count > 0),
  );
  protected readonly canTeach = computed(() =>
    this.learners().some(({ talent_price }) => talent_price <= this.game.gold()),
  );

  protected readonly nextTool = computed(() => {
    const { tool, level } = this.mine().next_tool;
    return t().mine.tools[tool] + (level > 0 ? ` +${level}` : '');
  });

  /** How many a click hires, and for how much. */
  protected orderOf({ price, price_of_ten }: MineHelper): { count: number; price: number } {
    if (this.amount() === 'max') return mostFor(price, this.game.gold());
    return this.amount() === 10 ? { count: 10, price: price_of_ten } : { count: 1, price };
  }

  protected gainOf(helper: MineHelper): number {
    return this.amount() === 10 ? helper.gain_of_ten : helper.gain;
  }

  /** What the next level brings. */
  protected amountOf({ helper, talent }: MineHelper): number {
    return TALENT_AMOUNTS[helper] * (talent + 1);
  }

  protected teach({ helper }: MineHelper, { currentTarget }: Event): void {
    if (this.game.isBusy()) return;
    this.game
      .act((api) => api.buyTalent(helper))
      .then(() => burst(currentTarget as Element), this.toast.showError);
  }

  protected buyTool({ currentTarget }: Event): void {
    if (this.game.isBusy()) return;
    this.game
      .act((api) => api.buyTool())
      .then(() => burst(currentTarget as Element), this.toast.showError);
  }

  protected hire(helper: MineHelper, { currentTarget }: Event): void {
    if (this.game.isBusy()) return;
    const amount = this.orderOf(helper).count;
    const isMilestone = helper.count + amount >= helper.next_milestone;
    this.game
      .act((api) => api.hire(helper.helper, amount))
      .then(() => {
        // Only for something special, a new kind or twice the speed.
        if (helper.count === 0 || isMilestone) burst(currentTarget as Element);
      }, this.toast.showError);
  }
}
