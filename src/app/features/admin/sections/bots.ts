import { Component, computed, inject, untracked } from '@angular/core';
import { AdminService } from '../../../shared/admin.service';
import { formatBytes, formatPercent } from '../../../shared/bytes';
import { BotSlot } from '../../../shared/components/bot-slot';
import { ErrorView } from '../../../shared/components/error-view';
import { Icon } from '../../../shared/components/icon';
import { LoadingView } from '../../../shared/components/loading-view';
import { t } from '../../../shared/i18n/i18n';
import { InstanceList } from '../../../shared/instance-list';
import { displayedStatus } from '../../../shared/instance-status';
import type { InstanceAction } from '../../../shared/instances.service';
import { lastingResource } from '../../../shared/lasting-resource';
import { botTypeInfo, instanceName } from '../../../shared/miner-types';
import { pollWhileVisible } from '../../../shared/polling';
import { ServerService } from '../../../shared/server.service';
import { TableSort } from '../../../shared/table-sort';
import { isActive } from '../../../shared/attention';
import { compareBots, groupByOwner } from '../bot-order';
import { ADMIN_BOT_VIEWS, adminBotView, setAdminBotView } from '../admin-bot-view';
import { ActionMenu } from '../../../shared/components/action-menu';
import { type AdminBot, BotTable } from '../components/bot-table';
import { Confirmation } from '../confirmation';

const REFRESH_MS = 10_000;

/** The bots of all users with their usage. */
@Component({
  selector: 'app-bots',
  imports: [ActionMenu, BotSlot, BotTable, ErrorView, Icon, LoadingView],
  templateUrl: './bots.html',
})
export class BotsSection {
  protected readonly t = t;
  protected readonly views = ADMIN_BOT_VIEWS;
  protected readonly view = adminBotView;
  protected readonly setView = setAdminBotView;
  protected readonly isActive = isActive;
  protected readonly formatBytes = formatBytes;
  protected readonly formatPercent = formatPercent;
  private readonly adminService = inject(AdminService);
  private readonly server = inject(ServerService);
  private readonly confirmation = inject(Confirmation);
  protected readonly list = inject(InstanceList);

  protected readonly usage = lastingResource({ loader: () => this.adminService.usage() });
  protected readonly bots = computed((): AdminBot[] => {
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
  protected readonly sort = new TableSort<AdminBot>({
    name: ({ type }) => type,
    owner: ({ owner }) => owner,
    status: ({ instance }) => t().status[displayedStatus(instance)],
    cpu: ({ usage }) => usage?.cpu_percent,
    memory: ({ usage }) => usage?.memory_bytes,
  });
  /** What does not change on its own. */
  private readonly names = computed(() =>
    JSON.stringify(this.bots().map(({ instance, owner, name }) => [instance.id, owner, name])),
  );
  /** Only changes with a click or the names, or rows would move under the cursor with every refresh. */
  private readonly order = computed(() => {
    this.names();
    return this.sort.apply(untracked(this.bots)).map(({ instance }) => instance.id);
  });
  protected readonly rows = computed(() => {
    const bots = new Map(this.bots().map((bot) => [bot.instance.id, bot]));
    return this.order().flatMap((id) => bots.get(id) ?? []);
  });
  protected readonly groups = computed(() => groupByOwner(this.bots()));
  private readonly running = computed(
    () => this.list.instances().filter(({ status }) => status === 'running').length,
  );
  /** They would start again by themselves. */
  private readonly waiting = computed(
    () => this.list.instances().filter((bot) => bot.waits_for_drops || bot.retry_at).length,
  );
  /** Number of bots that each action for all bots would affect. */
  protected readonly affected = computed((): [InstanceAction, number][] => [
    [
      'start',
      this.list.instances().filter((bot) => bot.status === 'stopped' && !bot.waits_for_drops)
        .length,
    ],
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
