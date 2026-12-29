import { Component, input, output } from '@angular/core';
import type { ConnectedIP } from '../../../shared/admin.service';
import { formatDateTime } from '../../../shared/dates';
import { EmptyValue } from '../../../shared/components/empty-value';
import { Button } from '../../../shared/components/button';
import { t } from '../../../shared/i18n/i18n';
import { SortHeader } from '../../../shared/components/sort-header';
import { TableSort, timeOf } from '../../../shared/table-sort';

@Component({
  selector: 'app-connected-ip-list',
  templateUrl: './connected-ip-list.html',
  imports: [Button, EmptyValue, SortHeader],
})
export class ConnectedIPList {
  protected readonly t = t;
  readonly connectedIPs = input.required<ConnectedIP[]>();
  readonly banIP = output<string>();

  protected readonly sort = new TableSort<ConnectedIP>({
    ip: ({ ip_address }) => ip_address,
    user: ({ username }) => username,
    country: ({ country }) => country,
    firstSeen: ({ first_seen }) => timeOf(first_seen),
    lastSeen: ({ last_seen }) => timeOf(last_seen),
    requests: ({ request_count }) => request_count,
  });
  protected readonly formatDateTime = formatDateTime;
}
