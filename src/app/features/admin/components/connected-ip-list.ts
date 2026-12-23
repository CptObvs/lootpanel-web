import { Component, input, output } from '@angular/core';
import type { ConnectedIP } from '../../../shared/admin.service';
import { formatDateTime } from '../../../shared/dates';
import { EmptyValue } from '../../../shared/components/empty-value';
import { Button } from '../../../shared/components/button';
import { t } from '../../../shared/i18n/i18n';

@Component({
  selector: 'app-connected-ip-list',
  templateUrl: './connected-ip-list.html',
  imports: [Button, EmptyValue],
})
export class ConnectedIPList {
  protected readonly t = t;
  readonly connectedIPs = input.required<ConnectedIP[]>();
  readonly banIP = output<string>();

  protected readonly formatDateTime = formatDateTime;
}
