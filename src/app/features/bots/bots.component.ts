import { Component, computed, inject, linkedSignal, signal, untracked } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { attentionFirst, summarize } from '../../shared/attention';
import { BotOffer } from '../../shared/components/bot-offer';
import { Button } from '../../shared/components/button';
import { ErrorView } from '../../shared/components/error-view';
import { Icon } from '../../shared/components/icon';
import { LoadingView } from '../../shared/components/loading-view';
import { PageHeader } from '../../shared/components/page-header';
import { PushOffer } from '../../shared/components/push-offer';
import { t } from '../../shared/i18n/i18n';
import { InstanceList } from '../../shared/instance-list';
import {
  BOT_TYPE_NAMES,
  type InstanceCreate,
  instanceName,
  PLATFORMS,
} from '../../shared/miner-types';
import { InstanceCard } from '../../shared/components/instance-card';
import { InstanceRow } from '../../shared/components/instance-row';
import { BOT_VIEWS, botView, setBotView } from '../../shared/bot-view';
import { LootOverview } from './components/loot-overview';
import { NewLoot } from './components/new-loot';
import { CreateInstanceDialog } from './dialogs/create-instance.dialog';
import { BOT_STATES, matchesMiner, type MinerFilter } from './miner-filter';

/** With more bots than this they can be filtered. */
const MAX_WITHOUT_FILTER = 6;

@Component({
  selector: 'app-bots',
  imports: [
    BotOffer,
    Button,
    CreateInstanceDialog,
    ErrorView,
    FormField,
    Icon,
    InstanceCard,
    InstanceRow,
    LoadingView,
    LootOverview,
    NewLoot,
    PageHeader,
    PushOffer,
  ],
  templateUrl: './bots.component.html',
})
export class BotsComponent {
  protected readonly list = inject(InstanceList);

  protected readonly t = t;
  protected readonly platforms = PLATFORMS;
  protected readonly states = BOT_STATES;
  protected readonly views = BOT_VIEWS;
  protected readonly view = botView;
  protected readonly setView = setBotView;

  protected readonly summary = computed(() =>
    this.list.own().length > 0
      ? summarize(this.list.own())
      : { attention: '', state: this.list.loading() ? '' : t().twitch.subtitle },
  );

  protected readonly showFilter = computed(() => this.list.own().length > MAX_WITHOUT_FILTER);
  protected readonly filter = form(signal<MinerFilter>({ text: '', state: 'all' }));
  protected readonly visibleBots = computed(() => {
    const place = this.places();
    const bots = [...this.list.own()].sort(
      (a, b) => (place.get(a.id) ?? 0) - (place.get(b.id) ?? 0),
    );
    if (!this.showFilter()) return bots;
    const filter = this.filter().value();
    return bots.filter((bot) => matchesMiner(bot, instanceName(bot), filter));
  });
  /** Bots that need the user come first. Only decided anew when there are other bots or another one
   * is pinned, so that nothing moves under a finger. */
  private readonly places = linkedSignal<string, Map<string, number>>({
    source: () =>
      this.list
        .own()
        .map(({ id, pinned }) => (pinned ? `${id}!` : id))
        .join(),
    computation: () =>
      untracked(() => {
        return new Map(attentionFirst(this.list.own()).map(({ id }, place) => [id, place]));
      }),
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
