import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { BotUsage } from '../../../shared/admin.service';
import { formatBytes, formatPercent } from '../../../shared/bytes';
import { BotSlot } from '../../../shared/components/bot-slot';
import { InstanceActions } from '../../../shared/components/instance-actions';
import { SortHeader } from '../../../shared/components/sort-header';
import { StatusBadge } from '../../../shared/components/status-badge';
import { formatTime } from '../../../shared/dates';
import { t, translateServerMessage } from '../../../shared/i18n/i18n';
import type { Instance } from '../../../shared/miner-types';
import type { TableSort } from '../../../shared/table-sort';

export interface AdminBot {
  instance: Instance;
  name: string;
  type: string;
  owner: string;
  usage: BotUsage | undefined;
}

@Component({
  selector: 'app-bot-table',
  imports: [BotSlot, InstanceActions, RouterLink, SortHeader, StatusBadge],
  host: { class: 'block' },
  templateUrl: './bot-table.html',
})
export class BotTable {
  protected readonly t = t;
  protected readonly translate = translateServerMessage;
  protected readonly formatTime = formatTime;
  protected readonly formatBytes = formatBytes;
  protected readonly formatPercent = formatPercent;
  readonly bots = input.required<AdminBot[]>();
  /** Without one, it is the short list of a single owner. */
  readonly sort = input<TableSort<AdminBot>>();
}
