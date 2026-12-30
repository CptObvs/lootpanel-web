import { Component, computed, input, output } from '@angular/core';
import { Button } from '../../../shared/components/button';
import { Modal } from '../../../shared/components/modal';
import { Sprite } from '../../../shared/components/sprite';
import { t } from '../../../shared/i18n/i18n';
import type { LeaderboardEntry } from '../../../shared/instances.service';
import { formatNumber } from '../../../shared/numbers';
import { achievementsOf, TIERS } from '../achievements';

/** Where experience comes from, and how to reach each goal. */
@Component({
  selector: 'app-community-help',
  imports: [Button, Modal, Sprite],
  template: `
    <dialog #dialog appModal class="max-w-xl" aria-labelledby="help-title" (close)="close.emit()">
      <h2 id="help-title" class="panel-title" tabindex="-1" autofocus>
        {{ t().community.xpTitle }}
      </h2>
      <dl class="mt-2 divide-y divide-line">
        @for (way of t().community.xpWays; track way.name) {
          <div class="flex items-baseline gap-3 py-1.5">
            <dt class="min-w-0 flex-1">
              {{ way.name }}
              @if (way.limit) {
                <span class="text-xs text-muted">{{ way.limit }}</span>
              }
            </dt>
            <dd class="shrink-0 font-semibold tabular-nums">{{ way.xp }} XP</dd>
          </div>
        }
      </dl>
      <h2 class="panel-title mt-5">{{ t().community.goals }}</h2>
      <ul class="mt-2 divide-y divide-line">
        @for (item of achievements(); track item.id) {
          <li class="flex items-start gap-3 py-2.5">
            <app-sprite class="size-8 shrink-0" [name]="item.sprite" />
            <div class="min-w-0 flex-1">
              <p class="font-semibold">{{ t().community.achievements[item.id].name }}</p>
              <p class="text-muted">{{ t().community.achievements[item.id].how }}</p>
              <p class="mt-1 flex flex-wrap gap-x-4 text-xs text-muted tabular-nums">
                @for (goal of item.goals; track goal) {
                  <span [class]="$index < item.tier ? 'font-semibold text-good' : ''"
                    >{{ t().community.tiers[tiers[$index]] }} {{ formatNumber(goal) }}</span
                  >
                }
              </p>
            </div>
          </li>
        }
      </ul>
      <div class="mt-4 flex justify-end">
        <app-button (click)="dialog.close()">{{ t().community.understood }}</app-button>
      </div>
    </dialog>
  `,
})
export class CommunityHelp {
  protected readonly t = t;
  protected readonly formatNumber = formatNumber;
  protected readonly tiers = TIERS;
  readonly entry = input.required<LeaderboardEntry>();
  readonly close = output();
  protected readonly achievements = computed(() => achievementsOf(this.entry()));
}
