import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { t } from '../i18n/i18n';
import { InstanceList } from '../instance-list';
import { botTypeInfo, type Instance, instanceName } from '../miner-types';
import { storeName } from '../stores';
import { BotSlot, moodOf } from './bot-slot';
import { Icon } from './icon';
import { DropsSummary } from './drops-summary';
import { InstanceActions } from './instance-actions';
import { InstanceNotices } from './instance-notices';
import { InstanceSetup } from './instance-setup';
import { PointsSummary } from './points-summary';
import { StatusBadge } from './status-badge';
import { StoreIcon } from './store-icon';
import { UptimeTimer } from './uptime-timer';

@Component({
  selector: 'app-instance-card',
  templateUrl: './instance-card.html',
  imports: [
    BotSlot,
    DropsSummary,
    Icon,
    InstanceActions,
    InstanceNotices,
    InstanceSetup,
    PointsSummary,
    RouterLink,
    StatusBadge,
    StoreIcon,
    UptimeTimer,
  ],
  host: { class: 'panel flex flex-col gap-4 p-4 sm:p-5 sm:pb-4' },
})
export class InstanceCard {
  private readonly list = inject(InstanceList);
  private readonly currentUser = inject(AuthService).currentUser;
  readonly instance = input.required<Instance>();

  protected readonly t = t;
  protected readonly storeName = storeName;
  protected readonly info = computed(() => botTypeInfo(this.instance().miner_type));
  protected readonly name = computed(() => instanceName(this.instance()));
  protected readonly mood = computed(() => moodOf(this.instance()));
  /** Only for the bots of others, which admins see. */
  protected readonly ownerName = computed(() =>
    this.instance().user_id === this.currentUser()?.id
      ? null
      : this.list.ownerName(this.instance()),
  );
  protected readonly isRunning = computed(() => this.instance().status === 'running');
}
