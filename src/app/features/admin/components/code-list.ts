import { Component, computed, inject, input, output } from '@angular/core';
import { type Code, inviteLink, sortCodes } from '../../../shared/codes.service';
import { ExpiryTimer } from '../../../shared/components/expiry-timer';
import { EmptyValue } from '../../../shared/components/empty-value';
import { formatDateTime } from '../../../shared/dates';
import { Button } from '../../../shared/components/button';
import { t } from '../../../shared/i18n/i18n';
import { Icon } from '../../../shared/components/icon';
import { ClipboardService } from '../../../shared/clipboard.service';

@Component({
  selector: 'app-code-list',
  templateUrl: './code-list.html',
  imports: [ExpiryTimer, EmptyValue, Button, Icon],
})
export class CodeList {
  protected readonly t = t;
  protected readonly clipboard = inject(ClipboardService);
  readonly codes = input.required<Code[]>();
  readonly deleteCode = output<string>();
  protected readonly sortedCodes = computed(() => sortCodes(this.codes()));

  protected readonly inviteLink = inviteLink;
  protected readonly formatDateTime = formatDateTime;
}
