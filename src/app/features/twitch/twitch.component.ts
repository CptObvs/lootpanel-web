import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { AuthService } from '../../core/auth/auth.service';
import { summarize } from '../../shared/attention';
import { BotOffer } from '../../shared/components/bot-offer';
import { Button } from '../../shared/components/button';
import { ErrorView } from '../../shared/components/error-view';
import { Icon } from '../../shared/components/icon';
import { LoadingView } from '../../shared/components/loading-view';
import { PageHeader } from '../../shared/components/page-header';
import { t } from '../../shared/i18n/i18n';
import { InstanceList } from '../../shared/instance-list';
import type { InstanceStatus } from '../../shared/instance-status';
import { botTypeInfo, type InstanceCreate, instanceName, typesOf } from '../../shared/miner-types';
import { InstanceCard } from '../../shared/components/instance-card';
import { CreateInstanceDialog } from './dialogs/create-instance.dialog';
import { matchesMiner, type MinerFilter } from './miner-filter';

/** With more miners than this they can be filtered. */
const MAX_WITHOUT_FILTER = 6;
const STATUSES: InstanceStatus[] = ['running', 'stopped', 'starting', 'stopping'];

@Component({
  selector: 'app-twitch',
  imports: [
    BotOffer,
    Button,
    CreateInstanceDialog,
    ErrorView,
    FormField,
    Icon,
    InstanceCard,
    LoadingView,
    PageHeader,
  ],
  templateUrl: './twitch.component.html',
})
export class TwitchComponent {
  private readonly user = inject(AuthService).currentUser;
  protected readonly list = inject(InstanceList);

  protected readonly t = t;
  protected readonly types = typesOf('/twitch');
  protected readonly info = botTypeInfo;
  protected readonly statuses = STATUSES;

  protected readonly miners = computed(() =>
    this.list.instances().filter(({ miner_type }) => botTypeInfo(miner_type).page === '/twitch'),
  );
  protected readonly description = computed(() =>
    this.miners().length > 0 ? summarize(this.miners()) : t().twitch.subtitle,
  );

  protected readonly showFilter = computed(() => this.miners().length > MAX_WITHOUT_FILTER);
  protected readonly filter = form(signal<MinerFilter>({ text: '', status: 'all' }));
  protected readonly visibleMiners = computed(() => {
    if (!this.showFilter()) return this.miners();
    const filter = this.filter().value();
    return this.miners().filter((miner) =>
      matchesMiner(miner, [instanceName(miner), this.list.ownerName(miner)], filter),
    );
  });

  /** What the user could add. */
  protected readonly missingTypes = computed(() => {
    if (this.showFilter() || this.list.limitReached()) return [];
    const own = this.miners().filter(({ user_id }) => user_id === this.user()?.id);
    return this.types.filter((type) => !own.some(({ miner_type }) => miner_type === type));
  });

  /** The type chosen first in the dialog for a new miner, null while it is closed. */
  protected readonly createType = signal<string | null>(null);

  protected create(body: InstanceCreate): void {
    this.list.create(body, () => this.createType.set(null));
  }

  protected openCreate(type = this.types[0]): void {
    this.list.createError.set('');
    this.createType.set(type);
  }
}
