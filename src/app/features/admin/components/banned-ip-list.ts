import { Component, input, output } from '@angular/core';
import type { BannedIP } from '../../../shared/admin.service';
import { formatDateTime } from '../../../shared/dates';
import { Button } from '../../../shared/components/button';
import { t } from '../../../shared/i18n/i18n';
import { ExpiryTimer } from '../../../shared/components/expiry-timer';

@Component({
  selector: 'app-banned-ip-list',
  templateUrl: './banned-ip-list.html',
  imports: [Button, ExpiryTimer],
})
export class BannedIPList {
  protected readonly t = t;
  readonly bannedIPs = input.required<BannedIP[]>();
  readonly unban = output<string>();

  protected readonly formatDateTime = formatDateTime;
}
