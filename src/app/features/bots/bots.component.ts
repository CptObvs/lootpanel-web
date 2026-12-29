import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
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
import {
  BOT_TYPE_NAMES,
  type InstanceCreate,
  instanceName,
  PLATFORMS,
} from '../../shared/miner-types';
import { InstanceCard } from '../../shared/components/instance-card';
import { InstanceRow } from '../../shared/components/instance-row';
import { EpicOffers } from '../../shared/components/epic-offers';
import { BOT_VIEWS, botView, setBotView } from '../../shared/bot-view';
import { CreateInstanceDialog } from './dialogs/create-instance.dialog';
import { matchesMiner, type MinerFilter } from './miner-filter';

/** With more bots than this they can be filtered. */
const MAX_WITHOUT_FILTER = 6;
const STATUSES: InstanceStatus[] = ['running', 'stopped', 'starting', 'stopping'];

@Component({
  selector: 'app-bots',
  imports: [
    BotOffer,
    Button,
    CreateInstanceDialog,
    EpicOffers,
    ErrorView,
    FormField,
    Icon,
    InstanceCard,
    InstanceRow,
    LoadingView,
    PageHeader,
  ],
  templateUrl: './bots.component.html',
})
export class BotsComponent {
  protected readonly list = inject(InstanceList);

  protected readonly t = t;
  protected readonly platforms = PLATFORMS;
  protected readonly statuses = STATUSES;
  protected readonly views = BOT_VIEWS;
  protected readonly view = botView;
  protected readonly setView = setBotView;

  protected readonly description = computed(() =>
    this.list.own().length > 0 ? summarize(this.list.own()) : t().twitch.subtitle,
  );

  protected readonly showFilter = computed(() => this.list.own().length > MAX_WITHOUT_FILTER);
  protected readonly filter = form(signal<MinerFilter>({ text: '', status: 'all' }));
  protected readonly visibleBots = computed(() => {
    if (!this.showFilter()) return this.list.own();
    const filter = this.filter().value();
    return this.list.own().filter((bot) => matchesMiner(bot, instanceName(bot), filter));
  });

  /** The type chosen first in the dialog for a new bot, null while it is closed. */
  protected readonly createType = signal<string | null>(null);

  protected readonly ownTypes = computed(() => this.list.own().map((bot) => bot.miner_type));

  protected create(body: InstanceCreate): void {
    this.list.create(body, () => this.createType.set(null));
  }

  protected openCreate(type = BOT_TYPE_NAMES[0]): void {
    this.list.createError.set('');
    this.createType.set(type);
  }
}
