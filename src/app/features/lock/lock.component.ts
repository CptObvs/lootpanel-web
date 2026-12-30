import { Component } from '@angular/core';
import { ChatPanel } from '../../shared/components/chat-panel';
import { CommunityTabs } from '../../shared/components/community-tabs';
import { PageHeader } from '../../shared/components/page-header';
import { t } from '../../shared/i18n/i18n';
import { DailyLock } from './daily-lock';

/** The puzzle of the day, next to the chat where others brag about it. */
@Component({
  selector: 'app-lock',
  imports: [ChatPanel, CommunityTabs, DailyLock, PageHeader],
  template: `
    <app-page-header class="mb-4" [title]="t().nav.community" />
    <app-community-tabs />
    <div class="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_21rem]">
      <app-daily-lock />
      <app-chat-panel class="h-112" />
    </div>
  `,
})
export class LockComponent {
  protected readonly t = t;
}
