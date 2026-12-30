import { Component } from '@angular/core';
import { PageHeader } from '../../shared/components/page-header';
import { t } from '../../shared/i18n/i18n';
import { NotificationKinds } from './components/notification-kinds';
import { NotificationSettings } from './components/notification-settings';
import { PushSettings } from './components/push-settings';

/** Where LootPanel reports to the user, and what about. */
@Component({
  selector: 'app-notifications',
  imports: [NotificationKinds, NotificationSettings, PageHeader, PushSettings],
  template: `
    <app-page-header [title]="t().nav.notifications" />
    <div class="panel max-w-2xl divide-y divide-line">
      <app-push-settings class="block p-4" />
      <app-notification-settings class="block p-4" />
      <app-notification-kinds class="p-4" />
    </div>
  `,
})
export class NotificationsComponent {
  protected readonly t = t;
}
