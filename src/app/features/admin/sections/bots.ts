import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminService } from '../../../shared/admin.service';
import { formatBytes, formatPercent } from '../../../shared/bytes';
import { BotSlot } from '../../../shared/components/bot-slot';
import { ErrorView } from '../../../shared/components/error-view';
import { InstanceActions } from '../../../shared/components/instance-actions';
import { LoadingView } from '../../../shared/components/loading-view';
import { StatusBadge } from '../../../shared/components/status-badge';
import { t, translateServerMessage } from '../../../shared/i18n/i18n';
import { InstanceList } from '../../../shared/instance-list';
import type { InstanceAction } from '../../../shared/instances.service';
import { lastingResource } from '../../../shared/lasting-resource';
import { botTypeInfo, instanceName } from '../../../shared/miner-types';
import { pollWhileVisible } from '../../../shared/polling';
import { ServerService } from '../../../shared/server.service';
import { compareBots } from '../bot-order';
import { ActionMenu } from '../components/action-menu';
import { Confirmation } from '../confirmation';

const REFRESH_MS = 10_000;

/** The bots of all users with their usage. */
@Component({
  selector: 'app-bots',
  imports: [ActionMenu, BotSlot, ErrorView, InstanceActions, LoadingView, RouterLink, StatusBadge],
  templateUrl: './bots.html',
})
export class BotsSection {
  protected readonly t = t;
  protected readonly translate = translateServerMessage;
  protected readonly formatBytes = formatBytes;
  protected readonly formatPercent = formatPercent;
  private readonly adminService = inject(AdminService);
  private readonly server = inject(ServerService);
  private readonly confirmation = inject(Confirmation);
  protected readonly list = inject(InstanceList);

  protected readonly usage = lastingResource({ loader: () => this.adminService.usage() });
  protected readonly bots = computed(() => {
    const usage = new Map(this.usage.value()?.map((entry) => [entry.instance_id, entry]));
    return this.list
      .instances()
      .map((instance) => ({
        instance,
        name: instanceName(instance),
        type: botTypeInfo(instance.miner_type).label,
        owner: this.list.ownerName(instance) ?? '',
        usage: instance.status === 'running' ? usage.get(instance.id) : undefined,
      }))
      .sort(compareBots);
  });
  private readonly running = computed(
    () => this.list.instances().filter(({ status }) => status === 'running').length,
  );
  /** They would start again by themselves. */
  private readonly waiting = computed(
    () => this.list.instances().filter(({ waits_for_drops }) => waits_for_drops).length,
  );
  /** Number of bots that each action for all bots would affect. */
  protected readonly affected = computed((): [InstanceAction, number][] => [
    ['start', this.list.instances().filter(({ status }) => status === 'stopped').length],
    ['restart', this.running()],
    ['stop', this.running() + this.waiting()],
  ]);

  constructor() {
    pollWhileVisible(this.usage, REFRESH_MS);
  }

  protected controlAll(action: InstanceAction, count: number): void {
    const texts = t().admin.allBots[action];
    this.confirmation.ask({
      title: texts.question(count),
      message: texts.text,
      action: texts.action,
      variant: action === 'stop' ? undefined : 'primary',
      onConfirm: () =>
        this.confirmation.report(this.server.controlAllBots(action), t().admin.allBots.done),
    });
  }
}
