import { Component, computed, inject, input, output } from '@angular/core';
import { type Code, inviteLink, sortCodes } from '../../../shared/codes.service';
import { ExpiryTimer } from '../../../shared/components/expiry-timer';
import { EmptyValue } from '../../../shared/components/empty-value';
import { formatDateTime } from '../../../shared/dates';
import { Button } from '../../../shared/components/button';
import { t } from '../../../shared/i18n/i18n';
import { Icon } from '../../../shared/components/icon';
import { ClipboardService } from '../../../shared/clipboard.service';
import { SortHeader } from '../../../shared/components/sort-header';
import { TableSort, timeOf } from '../../../shared/table-sort';

@Component({
  selector: 'app-code-list',
  templateUrl: './code-list.html',
  imports: [ExpiryTimer, EmptyValue, Button, Icon, SortHeader],
})
export class CodeList {
  protected readonly t = t;
  protected readonly clipboard = inject(ClipboardService);
  readonly codes = input.required<Code[]>();
  readonly deleteCode = output<string>();
  protected readonly sort = new TableSort<Code>({
    code: ({ code }) => code,
    createdBy: ({ created_by_username }) => created_by_username,
    status: ({ used_at, is_valid }) =>
      used_at ? t().codes.used : is_valid ? t().codes.valid : t().codes.expired,
    usedBy: ({ used_by }) => used_by,
    expires: ({ expires_at }) => timeOf(expires_at),
  });
  protected readonly sortedCodes = computed(() => this.sort.apply(sortCodes(this.codes())));

  protected readonly inviteLink = inviteLink;
  protected readonly formatDateTime = formatDateTime;
}
