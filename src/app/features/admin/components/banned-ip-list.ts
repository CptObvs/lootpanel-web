import { Component, input, output } from '@angular/core';
import type { BannedIP } from '../../../shared/admin.service';
import { formatDateTime } from '../../../shared/dates';
import { Button } from '../../../shared/components/button';
import { t } from '../../../shared/i18n/i18n';
import { ExpiryTimer } from '../../../shared/components/expiry-timer';
import { SortHeader } from '../../../shared/components/sort-header';
import { TableSort, timeOf } from '../../../shared/table-sort';

@Component({
  selector: 'app-banned-ip-list',
  templateUrl: './banned-ip-list.html',
  imports: [Button, ExpiryTimer, SortHeader],
})
export class BannedIPList {
  protected readonly t = t;
  readonly bannedIPs = input.required<BannedIP[]>();
  readonly unban = output<string>();

  protected readonly sort = new TableSort<BannedIP>({
    ip: ({ ip_address }) => ip_address,
    bannedAt: ({ banned_at }) => timeOf(banned_at),
    expires: ({ banned_until }) => timeOf(banned_until),
    hits: ({ hit_count }) => hit_count,
  });
  protected readonly formatDateTime = formatDateTime;
}
