import { Component, effect, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { isOffline } from '../../api/connection';
import { t } from '../../shared/i18n/i18n';

/** Instead of a page that needs the server. Its address stays, and the page opens by itself later. */
@Component({
  selector: 'app-offline',
  imports: [RouterLink],
  template: `
    <p class="py-10 text-center text-muted">
      {{ t().offline.page }}
      <a routerLink="/community/mine" class="link whitespace-nowrap">{{ t().offline.game }}</a>
    </p>
  `,
})
export class OfflineComponent {
  protected readonly t = t;

  constructor() {
    const router = inject(Router);
    effect(() => {
      if (!isOffline()) {
        router.navigateByUrl(router.url, { onSameUrlNavigation: 'reload', replaceUrl: true });
      }
    });
  }
}
