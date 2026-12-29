import { Component, computed, input } from '@angular/core';
import { Sprite } from '../../../shared/components/sprite';
import { t } from '../../../shared/i18n/i18n';
import type { LeaderboardEntry } from '../../../shared/instances.service';
import { formatNumber } from '../../../shared/numbers';
import type { SpriteName } from '../../../shared/sprites';
import { addUp } from '../community-stats';

/** What all users have collected together, with a goal for everyone. */
@Component({
  selector: 'app-community-stats-panel',
  imports: [Sprite],
  host: { class: 'panel block' },
  template: `
    <h2 class="panel-title p-4 pb-0">{{ t().community.together }}</h2>
    <dl class="grid gap-4 p-4 sm:grid-cols-3">
      @for (item of stats().loot; track item.name) {
        <div class="flex items-center gap-3">
          <app-sprite class="size-9 shrink-0" [name]="sprites[item.name]" />
          <div class="flex min-w-0 flex-col-reverse">
            <dt class="text-xs text-muted">{{ t().community.values[item.name] }}</dt>
            <dd>
              <span class="text-lg font-bold tabular-nums">{{ formatNumber(item.total) }}</span>
              @if (item.recent > 0) {
                <span class="block text-xs text-muted tabular-nums">{{
                  t().community.recently(formatNumber(item.recent))
                }}</span>
              }
            </dd>
          </div>
        </div>
      }
    </dl>
    <div class="border-t border-line p-4">
      <p class="flex items-baseline justify-between gap-3 text-sm">
        <span>{{ t().community.goal(formatNumber(stats().goal)) }}</span>
        <span class="text-xs text-muted tabular-nums"
          >{{ formatNumber(stats().games) }} / {{ formatNumber(stats().goal) }}</span
        >
      </p>
      <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-raised" aria-hidden="true">
        <div
          class="h-full rounded-full bg-brand"
          [style.width.%]="(stats().games / stats().goal) * 100"
        ></div>
      </div>
    </div>
  `,
})
export class CommunityStatsPanel {
  protected readonly t = t;
  protected readonly formatNumber = formatNumber;
  protected readonly sprites = {
    games: 'handheld',
    drops: 'parachute',
    points: 'coin',
  } satisfies Record<string, SpriteName>;
  readonly entries = input.required<LeaderboardEntry[]>();
  protected readonly stats = computed(() => addUp(this.entries()));
}
