import { Component, inject } from '@angular/core';
import { t } from '../../../shared/i18n/i18n';
import { InstancesService } from '../../../shared/instances.service';
import { lastingResource } from '../../../shared/lasting-resource';

/** Free games that several users own and can play together. Nothing if there are none. */
@Component({
  selector: 'app-shared-games',
  host: { class: 'panel block empty:hidden' },
  template: `
    @if (games.value()?.length) {
      <div class="p-4">
        <h2 class="panel-title">{{ t().community.playTogether }}</h2>
        <p class="text-xs text-muted">{{ t().community.playTogetherHint }}</p>
      </div>
      <ul class="divide-y divide-line border-t border-line text-sm">
        @for (game of games.value(); track game.title) {
          <li class="flex flex-wrap justify-between gap-x-6 px-4 py-3">
            <span class="font-medium">{{ game.title }}</span>
            <span class="text-muted">{{ game.owners.join(', ') }}</span>
          </li>
        }
      </ul>
    }
  `,
})
export class SharedGames {
  protected readonly t = t;
  private readonly instances = inject(InstancesService);
  protected readonly games = lastingResource({ loader: () => this.instances.sharedGames() });
}
