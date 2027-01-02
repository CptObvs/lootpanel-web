import { Component, computed, inject, input } from '@angular/core';
import { AuthService } from '../../../core/auth/auth.service';
import { Icon } from '../../../shared/components/icon';
import { Sprite } from '../../../shared/components/sprite';
import { t } from '../../../shared/i18n/i18n';
import type { Mine } from '../../../shared/mine.service';
import { formatFactor } from '../../../shared/numbers';
import { REWARD_SPRITES, rewardName, sceneOf, WORLD_SIZE, worldAt, WORLDS } from '../mine-look';
import { MineGoalRow } from './mine-goal';

/** What to work on: goals, all worlds, and what there is to win on the way. */
@Component({
  selector: 'app-mine-journey',
  imports: [Icon, MineGoalRow, Sprite],
  host: { class: 'block' },
  template: `
    <section class="border-b border-line p-4">
      <p class="text-xs text-muted">
        {{ t().mine.goals.text(formatFactor(mine().factors.goals)) }}
      </p>
      <ul class="mt-3 grid gap-2">
        @for (goal of mine().goals; track goal.goal) {
          <li><app-mine-goal [goal]="goal" /></li>
        }
      </ul>
    </section>
    <ol class="grid gap-4 p-4 sm:grid-cols-2">
      @for (stage of stages(); track $index) {
        <li
          class="overflow-hidden rounded-lg border-2"
          [class]="stage.isHere ? 'border-accent-edge' : 'border-line'"
          [attr.aria-current]="stage.isHere ? 'step' : null"
        >
          <div class="relative h-28 overflow-hidden bg-[#1b1430]">
            <img
              class="size-full object-cover object-[50%_80%]"
              [class.mine-far]="!stage.isReached"
              [style.filter]="stage.isReached && stage.isLast ? 'hue-rotate(130deg)' : null"
              [src]="stage.scene"
              alt=""
              loading="lazy"
            />
            <app-sprite
              class="absolute bottom-3 left-1/2 size-14 -translate-x-1/2"
              [class.mine-unknown]="!stage.isReached"
              [name]="stage.sprite"
            />
            @if (stage.isHere) {
              <span
                class="absolute top-2 left-2 rounded bg-accent px-1.5 py-0.5 text-xs font-semibold text-on-accent"
                >{{ t().mine.here }}</span
              >
            } @else if (stage.isDone) {
              <span class="absolute top-2 left-2 rounded bg-[#1b1430] p-0.5 text-[#5fd6a0]">
                <app-icon name="check" class="size-4" />
                <span class="sr-only">{{ t().mine.reached }}</span>
              </span>
            }
          </div>
          <div class="p-3">
            <p class="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
              <span class="font-semibold">{{ stage.name }}</span>
              <span class="text-xs text-muted tabular-nums">{{ stage.depths }}</span>
            </p>
            <ul class="mt-2 flex flex-wrap gap-x-5 gap-y-2 empty:hidden">
              @for (item of stage.rewards; track item.reward) {
                <li class="flex items-center gap-2 text-xs">
                  @if (sprites[item.reward]; as sprite) {
                    <app-sprite
                      class="size-5"
                      [class.mine-unknown]="!item.isReached"
                      [name]="sprite"
                    />
                  } @else {
                    <b [class]="'text-base leading-5 name-' + item.reward" aria-hidden="true">{{
                      initial()
                    }}</b>
                  }
                  <span [class.text-muted]="!item.isReached">{{ item.name }}</span>
                  @if (item.isReached) {
                    <app-icon name="check" class="size-4 text-good" />
                    <span class="sr-only">{{ t().mine.reached }}</span>
                  } @else {
                    <span class="text-muted tabular-nums">{{ t().mine.depth(item.depth) }}</span>
                  }
                </li>
              }
            </ul>
          </div>
        </li>
      }
    </ol>
  `,
})
export class MineJourney {
  protected readonly t = t;
  protected readonly formatFactor = formatFactor;
  protected readonly sprites = REWARD_SPRITES;
  private readonly auth = inject(AuthService);
  readonly mine = input.required<Mine>();
  protected readonly initial = computed(() => this.auth.currentUser()?.username[0].toUpperCase());
  protected readonly stages = computed(() => {
    const { record, rewards, depth } = this.mine();
    const { index: world, isDeeper } = worldAt(depth);
    // The one behind the last world has no end.
    return Array.from({ length: WORLDS.length + 1 }, (_, index) => {
      const isLast = index === WORLDS.length;
      const [from, to] = [index * WORLD_SIZE, isLast ? Infinity : (index + 1) * WORLD_SIZE];
      const isReached = record >= from;
      return {
        isReached,
        isLast,
        isDone: record > to,
        isHere: isDeeper ? isLast : index === world,
        scene: sceneOf(isLast ? index - 1 : index),
        sprite: isLast ? ('vault' as const) : WORLDS[index].boss,
        name: !isReached ? '???' : isLast ? t().mine.endless : t().mine.worlds[index].name,
        depths: isLast ? t().mine.from(from + 1) : t().mine.fromTo(from + 1, to),
        rewards: rewards
          .filter(({ depth }) => depth > from && depth <= to)
          .map((item) => ({ ...item, name: rewardName(item), isReached: item.depth <= record })),
      };
    });
  });
}
