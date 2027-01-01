import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { botTypeInfo, type Instance, instanceName } from '../miner-types';
import { isActive } from '../attention';
import { BotNow } from './bot-now';
import { BotSlot } from './bot-slot';
import { DropsSummary } from './drops-summary';
import { GamesSummary } from './games-summary';
import { Icon } from './icon';
import { t } from '../i18n/i18n';
import { InstanceNotices } from './instance-notices';
import { InstanceSetup } from './instance-setup';
import { PointsSummary } from './points-summary';
import { PowerSwitch } from './power-switch';
import { StatusBadge } from './status-badge';
import { SteamSummary } from './steam-summary';
import { TimeLeft } from './time-left';

/** A bot in one line. Only what the user has to do takes more space. */
@Component({
  selector: 'app-instance-row',
  imports: [
    BotNow,
    BotSlot,
    DropsSummary,
    GamesSummary,
    Icon,
    InstanceNotices,
    InstanceSetup,
    PointsSummary,
    PowerSwitch,
    RouterLink,
    StatusBadge,
    SteamSummary,
    TimeLeft,
  ],
  host: { class: 'relative block px-4 py-3 transition-colors duration-150 hover:bg-raised/50' },
  template: `
    <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
      <app-bot-slot
        [style.view-transition-name]="'bot-' + instance().id"
        class="size-10"
        [class.opacity-60]="!active()"
        [type]="instance().miner_type"
      />
      <div class="min-w-0 flex-1 basis-24">
        <h2 class="truncate font-semibold">
          <!-- As on the cards, the link covers everything that is not relative. -->
          <a
            [routerLink]="['/instances', instance().id]"
            class="underline-offset-4 after:absolute after:inset-0 hover:underline"
            >{{ name() }}</a
          >
          @if (instance().pinned) {
            <app-icon
              name="pin"
              class="ml-1 align-middle text-brand"
              [title]="t().bot.pinned"
            /><span class="sr-only">{{ t().bot.pinned }}</span>
          }
        </h2>
        <div class="flex flex-wrap items-center gap-x-3">
          @if (name() !== info().label) {
            <span class="text-xs text-muted">{{ info().label }}</span>
          }
          <app-status-badge class="flex" [instance]="instance()" />
          <app-time-left class="relative" [instance]="instance()" />
        </div>
      </div>
      <div class="order-1 min-w-0 basis-full pl-14 empty:hidden sm:order-none sm:basis-72 sm:pl-0">
        @if (info().hasStreamers) {
          <app-points-summary size="row" [instance]="instance()" />
        } @else if (info().hasDrops) {
          <app-drops-summary size="row" [instance]="instance()" />
        } @else if (info().hasStoreLogins) {
          <app-games-summary size="row" [instance]="instance()" />
        } @else if (info().hasSteamCards) {
          <app-steam-summary size="row" [instance]="instance()" />
        }
        @if (instance().status === 'running' && info().platform === 'twitch') {
          <app-bot-now class="mt-1" [instance]="instance()" />
        }
      </div>
      <app-power-switch class="relative" [instance]="instance()" />
    </div>
    <div class="mt-3 flex flex-col gap-3 pl-14 not-has-[>*>*]:hidden">
      <app-instance-notices class="relative" [instance]="instance()" />
      <app-instance-setup class="relative" [instance]="instance()" />
    </div>
  `,
})
export class InstanceRow {
  readonly instance = input.required<Instance>();

  protected readonly t = t;
  protected readonly info = computed(() => botTypeInfo(this.instance().miner_type));
  protected readonly name = computed(() => instanceName(this.instance()));
  protected readonly active = computed(() => isActive(this.instance()));
}
