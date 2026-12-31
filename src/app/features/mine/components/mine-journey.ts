import { Component, computed, inject, input } from '@angular/core';
import { AuthService } from '../../../core/auth/auth.service';
import { Icon } from '../../../shared/components/icon';
import { Sprite } from '../../../shared/components/sprite';
import { t } from '../../../shared/i18n/i18n';
import type { Mine } from '../../../shared/mine.service';
import { REWARD_SPRITES, rewardName, WORLD_SIZE, WORLDS } from '../mine-look';

/** All worlds, and what there is to win on the way. */
@Component({
  selector: 'app-mine-journey',
  imports: [Icon, Sprite],
  host: { class: 'block' },
  template: `
    <ol class="divide-y divide-line">
      @for (stage of stages(); track $index) {
        <li class="flex gap-3 p-4">
          <app-sprite
            class="size-10 shrink-0"
            [class.mine-unknown]="!stage.isReached"
            [name]="stage.sprite"
          />
          <div class="min-w-0 flex-1">
            <p class="flex flex-wrap items-baseline gap-x-3 text-sm">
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
  protected readonly sprites = REWARD_SPRITES;
  private readonly auth = inject(AuthService);
  readonly mine = input.required<Mine>();
  protected readonly initial = computed(() => this.auth.currentUser()?.username[0].toUpperCase());
  protected readonly stages = computed(() => {
    const { record, rewards } = this.mine();
    // The one behind the last world has no end.
    return Array.from({ length: WORLDS.length + 1 }, (_, index) => {
      const isLast = index === WORLDS.length;
      const [from, to] = [index * WORLD_SIZE, isLast ? Infinity : (index + 1) * WORLD_SIZE];
      const isReached = record >= from;
      return {
        isReached,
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
