import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { botTypeInfo, type Instance, instanceName } from '../miner-types';
import { isLive } from './bot-slot';
import { DropsSummary } from './drops-summary';
import { GamesSummary } from './games-summary';
import { InstanceActions } from './instance-actions';
import { InstanceNotices } from './instance-notices';
import { InstanceSetup } from './instance-setup';
import { PointsSummary } from './points-summary';
import { BotPicture } from './bot-picture';
import { StatusBadge } from './status-badge';
import { TimeLeft } from './time-left';
import { UptimeTimer } from './uptime-timer';

@Component({
  selector: 'app-instance-card',
  templateUrl: './instance-card.html',
  imports: [
    DropsSummary,
    GamesSummary,
    InstanceActions,
    InstanceNotices,
    InstanceSetup,
    PointsSummary,
    RouterLink,
    BotPicture,
    StatusBadge,
    TimeLeft,
    UptimeTimer,
  ],
  host: {
    class:
      'panel relative flex flex-col overflow-hidden transition-colors duration-150 hover:border-line-strong',
  },
})
export class InstanceCard {
  readonly instance = input.required<Instance>();

  protected readonly info = computed(() => botTypeInfo(this.instance().miner_type));
  protected readonly name = computed(() => instanceName(this.instance()));
  protected readonly live = computed(() => isLive(this.instance()));
  protected readonly isRunning = computed(() => this.instance().status === 'running');
}
