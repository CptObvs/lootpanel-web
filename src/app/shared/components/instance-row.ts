import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { botTypeInfo, type Instance, instanceName } from '../miner-types';
import { BotSlot, isLive } from './bot-slot';
import { DropsSummary } from './drops-summary';
import { GamesSummary } from './games-summary';
import { InstanceActions } from './instance-actions';
import { InstanceNotices } from './instance-notices';
import { InstanceSetup } from './instance-setup';
import { PointsSummary } from './points-summary';
import { StatusBadge } from './status-badge';
import { TimeLeft } from './time-left';

/** A bot in one line. Only what the user has to do takes more space. */
@Component({
  selector: 'app-instance-row',
  imports: [
    BotSlot,
    DropsSummary,
    GamesSummary,
    InstanceActions,
    InstanceNotices,
    InstanceSetup,
    PointsSummary,
    RouterLink,
    StatusBadge,
    TimeLeft,
  ],
  host: { class: 'relative block px-4 py-3 transition-colors duration-150 hover:bg-raised/50' },
  template: `
    <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
      <app-bot-slot class="size-10" [class.opacity-60]="!live()" [type]="instance().miner_type" />
      <div class="min-w-0 flex-1 basis-48 sm:basis-40">
        <h2 class="truncate font-semibold">
          <!-- As on the cards, the link covers everything that is not relative. -->
          <a
            [routerLink]="['/instances', instance().id]"
            class="underline-offset-4 after:absolute after:inset-0 hover:underline"
            >{{ name() }}</a
          >
        </h2>
        <div class="flex flex-wrap items-center gap-x-3">
          @if (name() !== info().label) {
            <span class="text-xs text-muted">{{ info().label }}</span>
          }
          <app-status-badge class="flex" [instance]="instance()" />
          <app-time-left class="relative" [instance]="instance()" />
        </div>
      </div>
      <div class="min-w-0 flex-1 basis-32 empty:hidden sm:flex-none sm:basis-72">
        @if (info().hasStreamers) {
          <app-points-summary compact [instance]="instance()" />
        } @else if (info().hasDrops) {
          <app-drops-summary compact [instance]="instance()" />
        } @else if (info().hasStoreLogins) {
          <app-games-summary compact [instance]="instance()" />
        }
      </div>
      <app-instance-actions
        class="relative ml-auto justify-end sm:min-w-46"
        [instance]="instance()"
        [deletable]="false"
        withNotices
      />
    </div>
    <div class="mt-3 flex flex-col gap-3 not-has-[>*>*]:hidden sm:pl-14">
      <app-instance-notices class="relative" [instance]="instance()" />
      <app-instance-setup class="relative" [instance]="instance()" />
    </div>
  `,
})
export class InstanceRow {
  readonly instance = input.required<Instance>();

  protected readonly info = computed(() => botTypeInfo(this.instance().miner_type));
  protected readonly name = computed(() => instanceName(this.instance()));
  protected readonly live = computed(() => isLive(this.instance()));
}
