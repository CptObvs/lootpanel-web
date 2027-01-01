import { Component, computed, inject } from '@angular/core';
import { AuthService } from '../../../core/auth/auth.service';
import { KeyFigures } from '../../../shared/components/key-figures';
import { t } from '../../../shared/i18n/i18n';
import { InstancesService } from '../../../shared/instances.service';
import { lastingResource } from '../../../shared/lasting-resource';
import { formatNumber } from '../../../shared/numbers';

const VALUES = ['games', 'drops', 'points'] as const;
const SPRITES = { games: 'handheld', drops: 'parachute', points: 'points' } as const;

/** What all bots of the user have brought lately. Nothing before the first loot. */
@Component({
  selector: 'app-loot-overview',
  imports: [KeyFigures],
  host: { class: 'block empty:hidden' },
  template: `
    @if (figures().length > 0) {
      <h2 class="mb-2 text-sm font-semibold">{{ t().results.lately }}</h2>
      <app-key-figures [figures]="figures()" />
    }
  `,
})
export class LootOverview {
  protected readonly t = t;
  private readonly instances = inject(InstancesService);
  private readonly auth = inject(AuthService);
  private readonly entries = lastingResource({ loader: () => this.instances.leaderboard() });
  protected readonly figures = computed(() => {
    const id = this.auth.currentUser()?.id;
    const loot = this.entries.value()?.find(({ user_id }) => user_id === id);
    if (!loot || VALUES.every((name) => loot.total[name] === 0)) return [];
    return VALUES.map((name) => ({
      sprite: SPRITES[name],
      label: t().community.values[name],
      value: formatNumber(loot.last_thirty_days[name]),
      note: t().results.inTotal(formatNumber(loot.total[name])),
    }));
  });
}
