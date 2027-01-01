import { Component, computed, inject, input, signal } from '@angular/core';
import { Button } from '../../../shared/components/button';
import { ConfirmDialog } from '../../../shared/components/confirm-dialog';
import { Sprite } from '../../../shared/components/sprite';
import { burst } from '../../../shared/effects';
import { t } from '../../../shared/i18n/i18n';
import type { Mine, MinePerk } from '../../../shared/mine.service';
import { ToastService } from '../../../shared/toast.service';
import { formatChange, formatFactor } from '../../../shared/numbers';
import { MineGame } from '../mine-game';
import { MineMeter } from './mine-meter';
import { PERK_AMOUNTS, PERK_SPRITES } from '../mine-look';

const BRANCHES: MinePerk['branch'][] = ['hand', 'helpers', 'luck', 'moving', 'coins'];

/** The skill tree. Stars from bosses and from moving on buy what stays in every mine. */
@Component({
  selector: 'app-mine-skills',
  imports: [Button, ConfirmDialog, MineMeter, Sprite],
  host: { class: 'block' },
  template: `
    <div class="flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
      <app-sprite class="size-10 shrink-0" name="star" />
      <div class="min-w-48 flex-1">
        <p class="font-semibold" role="status">{{ t().mine.stars(mine().stars) }}</p>
        @if (mine().stars_now > 0) {
          <p class="text-xs text-muted">
            {{ t().mine.moveOnHint(mine().stars_now) }}
            @if (gain() > 0) {
              <span class="font-semibold text-good">{{ t().mine.moreCoins(gain()) }}</span>
            }
          </p>
        } @else if (mine().stars_earned === 0) {
          <p class="text-xs text-muted">{{ t().mine.firstStar }}</p>
        }
      </div>
      @if (mine().stars_now > 0) {
        <app-button variant="secondary" [disabled]="game.isBusy()" (click)="isAsking.set(true)">{{
          t().mine.moveOn
        }}</app-button>
      }
    </div>
    <div class="grid gap-x-8 gap-y-3 px-4 pb-4 sm:grid-cols-2">
      @if (mine().stars_now === 0) {
        <app-mine-meter
          sprite="cart"
          [label]="t().mine.tooEarly(growth())"
          [value]="t().mine.depthOf(game.depth(), mine().exit_depth)"
          [share]="game.depth() / mine().exit_depth"
        />
      }
      <app-mine-meter
        sprite="coin"
        [label]="t().mine.nextCoin"
        [value]="t().mine.starsOf(mine().stars_since_coin, starsForCoin())"
        [share]="mine().stars_since_coin / starsForCoin()"
      />
    </div>
    <div class="grid grid-cols-5 gap-1 border-t border-line px-1 py-4 sm:gap-2 sm:px-4">
      @for (branch of branches(); track branch.name) {
        <section [attr.aria-label]="t().mine.branches[branch.name]">
          <h3 class="mb-2 text-center text-xs font-semibold text-muted">
            {{ t().mine.branches[branch.name] }}
          </h3>
          @for (item of branch.perks; track item.perk) {
            @if ($index > 0) {
              <i
                class="skill-line block"
                [class]="item.open ? 'bg-accent' : 'bg-line'"
                aria-hidden="true"
              ></i>
            }
            <button
              type="button"
              class="mx-auto grid w-14 justify-items-center gap-1 rounded-md border-2 bg-canvas p-1.5 aria-pressed:ring-2 aria-pressed:ring-brand"
              [class]="
                item.level > 0
                  ? 'border-accent-edge'
                  : item.open
                    ? 'border-line-strong'
                    : 'border-line'
              "
              [attr.aria-pressed]="chosen().perk === item.perk"
              [attr.aria-label]="
                t().mine.perks[item.perk].name + ', ' + t().mine.level(item.level, item.levels)
              "
              (click)="chosenName.set(item.perk)"
            >
              <app-sprite
                class="size-8"
                [class.mine-unknown]="!item.open"
                [name]="sprites[item.perk]"
              />
              <span class="flex h-1.5 gap-0.5" aria-hidden="true">
                @for (step of steps(item); track $index) {
                  <i class="w-1.5" [class]="step ? 'bg-accent' : 'bg-line-strong'"></i>
                }
              </span>
            </button>
          }
        </section>
      }
    </div>
    @let skill = chosen();
    @let texts = t().mine.perks[skill.perk];
    <div class="flex min-h-24 items-center gap-4 border-t border-line p-4" aria-live="polite">
      <div class="min-w-0 flex-1">
        <p class="font-semibold">{{ texts.name }}</p>
        <p class="text-xs text-muted">{{ texts.text }}</p>
        <p class="mt-1 text-sm tabular-nums">
          {{ texts.value(amounts[skill.perk](skill.level)) }}
          @if (skill.price !== null) {
            <span class="mx-1 text-muted"
              ><span aria-hidden="true">→</span
              ><span class="sr-only">, {{ t().mine.next }}:</span></span
            >
            <span class="font-semibold text-good">{{
              texts.value(amounts[skill.perk](skill.level + 1))
            }}</span>
          }
        </p>
      </div>
      @if (!skill.open) {
        <span class="max-w-28 text-right text-xs text-muted">{{ t().mine.locked(before()) }}</span>
      } @else if (skill.price !== null) {
        <app-button
          [variant]="skill.price > mine().stars ? 'secondary' : 'primary'"
          [disabled]="skill.price > mine().stars || game.isBusy()"
          (click)="buy(skill, $event)"
        >
          <span class="sr-only">{{ t().mine.buy(texts.name) }}</span>
          <app-sprite class="size-4" name="star" />{{ skill.price }}
        </app-button>
      } @else {
        <span class="tag">{{ t().mine.complete }}</span>
      }
    </div>
    @if (isAsking()) {
      <app-confirm-dialog
        [title]="t().mine.moveOnTitle"
        [message]="t().mine.moveOnText"
        [action]="t().mine.moveOn"
        variant="primary"
        (confirmed)="moveOn()"
        (close)="isAsking.set(false)"
      >
        <dl class="mt-4 divide-y divide-line border-y border-line text-sm">
          @for (row of benefits(); track row[0]) {
            <div class="flex justify-between gap-3 py-2">
              <dt class="text-muted">{{ row[0] }}</dt>
              <dd class="font-semibold text-good tabular-nums">{{ row[1] }}</dd>
            </div>
          }
        </dl>
      </app-confirm-dialog>
    }
  `,
})
export class MineSkills {
  protected readonly t = t;
  protected readonly sprites = PERK_SPRITES;
  protected readonly amounts = PERK_AMOUNTS;
  protected readonly game = inject(MineGame);
  private readonly toast = inject(ToastService);
  readonly mine = input.required<Mine>();
  protected readonly isAsking = signal(false);

  /** From top to bottom, each needs the one above. */
  protected readonly branches = computed(() =>
    BRANCHES.map((name) => ({
      name,
      perks: this.mine().perks.filter(({ branch }) => branch === name),
    })),
  );
  protected readonly chosenName = signal<MinePerk['perk']>('training');
  protected readonly chosen = computed(() =>
    this.mine().perks.find(({ perk }) => perk === this.chosenName())!,
  );
  /** What has to come first. */
  protected readonly before = computed(() => {
    const { perks } = this.branches().find(({ name }) => name === this.chosen().branch)!;
    const above = perks[perks.indexOf(this.chosen()) - 1];
    return above ? t().mine.perks[above.perk].name : '';
  });

  /** How many more coins an hour moving on brings right now. */
  protected readonly gain = computed(
    () => this.mine().coins_after_move - this.mine().coins_per_hour,
  );

  protected readonly starsForCoin = computed(
    () => this.mine().stars_since_coin + this.mine().stars_to_next_coin,
  );

  protected readonly growth = computed(() => {
    const { mines, next_mine } = this.mine().factors;
    return formatFactor(next_mine / mines);
  });
  /** What moving on brings. */
  protected readonly benefits = computed(() => {
    const texts = t().mine.benefits;
    const { factors, stars_now, tool, crew } = this.mine();
    return [
      [texts.strength, `${formatFactor(factors.mines)} → ${formatFactor(factors.next_mine)}`],
      [texts.stars, formatChange(stars_now)],
      ...(this.gain() > 0 ? [[texts.coins, formatChange(this.gain())]] : []),
      [texts.tool, t().mine.tools[tool]],
      [texts.crew, texts.comeAlong(crew)],
    ];
  });

  protected steps({ level, levels }: MinePerk): boolean[] {
    return Array.from({ length: levels }, (_, step) => step < level);
  }

  protected buy({ perk }: MinePerk, { currentTarget }: Event): void {
    this.game
      .act((api) => api.buyPerk(perk))
      .then(() => burst(currentTarget as Element), this.toast.showError);
  }

  protected moveOn(): void {
    this.game.act((api) => api.moveOn()).catch(this.toast.showError);
  }
}
