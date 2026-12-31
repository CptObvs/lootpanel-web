import { Component, inject } from '@angular/core';
import { GameCover } from '../../../shared/components/game-cover';
import { formatAgo } from '../../../shared/dates';
import { t } from '../../../shared/i18n/i18n';
import { InstancesService } from '../../../shared/instances.service';
import { lastingResource } from '../../../shared/lasting-resource';
import { storeName } from '../../../shared/stores';

/** What the bots of all users have claimed lately. Nothing if that was nothing. */
@Component({
  selector: 'app-latest-finds',
  imports: [GameCover],
  host: { class: 'panel block empty:hidden' },
  template: `
    @if (finds.value()?.length) {
      <div class="p-4">
        <h2 class="panel-title">{{ t().community.latest }}</h2>
        <p class="text-xs text-muted">{{ t().community.latestHint }}</p>
      </div>
      <ul class="divide-y divide-line border-t border-line text-sm">
        @for (find of finds.value(); track find.title) {
          <li class="flex items-center gap-3 px-4 py-2.5">
            <app-game-cover class="w-20 shrink-0" [game]="find" />
            <span class="min-w-0 flex-1">
              <span class="block truncate font-medium">{{ find.title }}</span>
              <span class="block text-xs text-muted">{{ storeName(find.store) }}</span>
            </span>
            <span class="max-w-2/5 text-right text-xs">
              <span class="block font-medium break-words">{{
                t().community.names(find.owners)
              }}</span>
              <span class="block text-muted">{{ formatAgo(find.time) }}</span>
            </span>
          </li>
        }
      </ul>
    }
  `,
})
export class LatestFinds {
  protected readonly t = t;
  protected readonly storeName = storeName;
  protected readonly formatAgo = formatAgo;
  private readonly instances = inject(InstancesService);
  protected readonly finds = lastingResource({ loader: () => this.instances.latestFinds() });
}
