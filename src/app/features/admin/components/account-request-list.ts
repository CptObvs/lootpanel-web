import { Component, input, output } from '@angular/core';
import type { AccountRequest } from '../../../shared/account-requests.service';
import { Button } from '../../../shared/components/button';
import { Icon } from '../../../shared/components/icon';
import { formatDateTime } from '../../../shared/dates';
import { t } from '../../../shared/i18n/i18n';

/** People who wait for an answer of an admin. */
@Component({
  selector: 'app-account-request-list',
  imports: [Button, Icon],
  host: { class: 'block' },
  template: `
    <ul>
      @for (request of requests(); track request.id) {
        <li class="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-line p-4">
          <div class="min-w-0 flex-1 basis-64">
            <p class="flex flex-wrap items-center gap-2">
              <span class="font-semibold break-all">{{ request.username }}</span>
              <span class="tag">{{ t().admin.accountRequests.types[request.type] }}</span>
              <span class="text-xs text-muted">{{ formatDateTime(request.created_at) }}</span>
            </p>
            <p class="mt-1 text-sm break-words text-muted">{{ request.note }}</p>
          </div>
          <div class="flex gap-2">
            <app-button variant="secondary" (click)="approve.emit(request)">{{
              t().admin.accountRequests.approve[request.type]
            }}</app-button>
            <app-button
              variant="ghost"
              [label]="t().admin.accountRequests.reject(request.username)"
              (click)="reject.emit(request)"
              ><app-icon name="trash"
            /></app-button>
          </div>
        </li>
      }
    </ul>
  `,
})
export class AccountRequestList {
  protected readonly t = t;
  protected readonly formatDateTime = formatDateTime;
  readonly requests = input.required<AccountRequest[]>();
  readonly approve = output<AccountRequest>();
  readonly reject = output<AccountRequest>();
}
