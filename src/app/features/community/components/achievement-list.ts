import { Component, computed, input } from '@angular/core';
import { Sprite } from '../../../shared/components/sprite';
import { t } from '../../../shared/i18n/i18n';
import type { LeaderboardEntry } from '../../../shared/instances.service';
import { formatNumber } from '../../../shared/numbers';
import { achievementsOf, TIERS } from '../achievements';

/** What a user has reached, and how far it is to the next tier. */
@Component({
  selector: 'app-achievement-list',
  imports: [Sprite],
  host: { class: 'block' },
  template: `
    <ul class="grid gap-x-6 gap-y-3 sm:grid-cols-2 xl:grid-cols-3">
      @for (item of achievements(); track item.id) {
        <li class="flex min-w-0 items-start gap-3">
          <app-sprite
            class="size-9 shrink-0"
            [class]="item.tier === 0 ? 'opacity-40 grayscale' : ''"
            [name]="item.sprite"
          />
          <div class="min-w-0 flex-1">
            <p class="flex items-baseline justify-between gap-2 text-sm">
              <span class="truncate font-medium">{{
                t().community.achievements[item.id].name
              }}</span>
              <span class="shrink-0 text-xs text-muted">{{
                item.tier > 0 ? t().community.tiers[tiers[item.tier - 1]] : ''
              }}</span>
            </p>
            <div class="progress mt-1" aria-hidden="true">
              <div [style.width.%]="item.percent"></div>
            </div>
            <p class="mt-1 flex justify-between gap-2 text-xs text-muted tabular-nums">
              <span class="min-w-0">{{
                item.goal === null
                  ? t().community.allReached
                  : t().community.achievements[item.id].task(formatNumber(item.goal))
              }}</span>
              <span class="shrink-0">{{ formatNumber(item.value) }}</span>
            </p>
          </div>
        </li>
      }
    </ul>
  `,
})
export class AchievementList {
  protected readonly t = t;
  protected readonly formatNumber = formatNumber;
  protected readonly tiers = TIERS;
  readonly entry = input.required<LeaderboardEntry>();
  protected readonly achievements = computed(() =>
    achievementsOf(this.entry()).map((item) => ({
      ...item,
      percent: item.goal === null ? 100 : Math.max(0, (item.value / item.goal) * 100),
    })),
  );
}
