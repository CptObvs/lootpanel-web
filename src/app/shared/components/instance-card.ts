import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { isActive } from '../attention';
import { t } from '../i18n/i18n';
import { botTypeInfo, type Instance, instanceName } from '../miner-types';
import { BotNow } from './bot-now';
import { isLive } from './bot-slot';
import { DropsSummary } from './drops-summary';
import { GamesSummary } from './games-summary';
import { Icon } from './icon';
import { InstanceNotices } from './instance-notices';
import { InstanceSetup } from './instance-setup';
import { PointsSummary } from './points-summary';
import { PowerSwitch } from './power-switch';
import { BotPicture } from './bot-picture';
import { StatusBadge } from './status-badge';
import { TimeLeft } from './time-left';
import { SteamSummary } from './steam-summary';
import { UptimeTimer } from './uptime-timer';

@Component({
  selector: 'app-instance-card',
  templateUrl: './instance-card.html',
  imports: [
    BotNow,
    DropsSummary,
    GamesSummary,
    Icon,
    InstanceNotices,
    InstanceSetup,
    PointsSummary,
    PowerSwitch,
    RouterLink,
    BotPicture,
    StatusBadge,
    SteamSummary,
    TimeLeft,
    UptimeTimer,
  ],
  host: {
    class:
      'panel relative flex flex-col overflow-hidden transition duration-150 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-lg',
  },
})
export class InstanceCard {
  protected readonly t = t;
  readonly instance = input.required<Instance>();

  protected readonly info = computed(() => botTypeInfo(this.instance().miner_type));
  protected readonly name = computed(() => instanceName(this.instance()));
  protected readonly active = computed(() => isActive(this.instance()));
  protected readonly live = computed(() => isLive(this.instance()));
  protected readonly isRunning = computed(() => this.instance().status === 'running');
}
