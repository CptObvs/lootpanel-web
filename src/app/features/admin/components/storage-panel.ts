import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatBytes } from '../../../shared/bytes';
import { Button } from '../../../shared/components/button';
import { ErrorView } from '../../../shared/components/error-view';
import { Icon } from '../../../shared/components/icon';
import { LoadingView } from '../../../shared/components/loading-view';
import { t } from '../../../shared/i18n/i18n';
import { InstanceList } from '../../../shared/instance-list';
import { lastingResource } from '../../../shared/lasting-resource';
import { trackLoading } from '../../../shared/loading';
import { instanceName } from '../../../shared/miner-types';
import { ServerService } from '../../../shared/server.service';
import { Confirmation } from '../confirmation';

const sum = (entries: { size_bytes: number }[]) =>
  entries.reduce((total, { size_bytes }) => total + size_bytes, 0);

/** What takes up disk space, and a button that deletes what nobody needs. */
@Component({
  selector: 'app-storage-panel',
  imports: [Button, ErrorView, Icon, LoadingView, RouterLink],
  host: { class: 'panel block p-4 text-sm' },
  template: `
    <h2 class="panel-title">{{ t().storage.title }}</h2>
    <p class="mb-3 text-xs text-muted">{{ t().storage.hint }}</p>
    @if (usage.error()) {
      <app-error-view [message]="usage.error()" />
    }
    @if (usage.value(); as storage) {
      <ul class="space-y-1">
        @for (group of groups(); track group.label) {
          <li>
            <details class="group">
              <summary
                class="flex min-h-9 list-none items-center gap-2 hover:text-brand pointer-coarse:min-h-11 [&::-webkit-details-marker]:hidden"
              >
                <app-icon
                  name="chevron-right"
                  class="text-muted transition-transform duration-150 group-open:rotate-90"
                />
                <span>{{ group.label }}</span>
                <span class="ml-auto tabular-nums">{{ formatBytes(group.bytes) }}</span>
              </summary>
              <ul class="mb-2 space-y-1 pl-6 text-xs text-muted">
                @for (entry of group.entries; track $index) {
                  <li class="flex gap-3">
                    @if (entry.link) {
                      <a [routerLink]="entry.link" class="min-w-0 truncate hover:text-brand">{{
                        entry.name
                      }}</a>
                    } @else {
                      <span class="min-w-0 truncate">{{ entry.name }}</span>
                    }
                    <span class="ml-auto shrink-0 tabular-nums">{{
                      formatBytes(entry.bytes)
                    }}</span>
                  </li>
                } @empty {
                  <li>{{ t().common.none }}</li>
                }
              </ul>
            </details>
          </li>
        }
        <li class="flex min-h-9 items-center gap-3 pl-6">
          <span>{{ t().storage.buildCache }}</span>
          <span class="ml-auto tabular-nums">{{ formatBytes(storage.build_cache_bytes) }}</span>
        </li>
        @if (storage.set_aside_bytes > 0) {
          <li class="flex min-h-9 items-center gap-3 pl-6">
            <span
              >{{ t().storage.setAside }}
              <span class="block text-xs text-muted">{{ t().storage.setAsideHint }}</span></span
            >
            <span class="ml-auto tabular-nums">{{ formatBytes(storage.set_aside_bytes) }}</span>
          </li>
        }
      </ul>
      <app-button
        class="mt-3"
        variant="secondary"
        [disabled]="!canCleanUp()"
        [loading]="cleaning()"
        (click)="askToCleanUp()"
        >{{ canCleanUp() ? t().storage.cleanUpAction : t().storage.clean }}</app-button
      >
    } @else if (!usage.error()) {
      <app-loading-view />
    }
  `,
})
export class StoragePanel {
  protected readonly t = t;
  protected readonly formatBytes = formatBytes;
  private readonly server = inject(ServerService);
  private readonly list = inject(InstanceList);
  private readonly confirmation = inject(Confirmation);

  protected readonly usage = lastingResource({ loader: () => this.server.storage() });
  protected readonly cleaning = signal(false);
  protected readonly groups = computed(() => {
    const { images = [], bots = [], leftovers = [] } = this.usage.value() ?? {};
    const byId = new Map(this.list.instances().map((instance) => [instance.id, instance]));
    return [
      {
        label: t().storage.images,
        bytes: sum(images),
        entries: images.map(({ name, size_bytes }) => ({ name, bytes: size_bytes, link: null })),
      },
      {
        label: t().storage.bots,
        bytes: sum(bots),
        entries: bots.map(({ instance_id: id, size_bytes }) => {
          const bot = byId.get(id);
          const owner = bot && this.list.ownerName(bot);
          const name = bot ? instanceName(bot) : id;
          return {
            name: owner ? `${name} · ${owner}` : name,
            bytes: size_bytes,
            link: `/instances/${id}`,
          };
        }),
      },
      {
        label: t().storage.leftovers(leftovers.length),
        bytes: sum(leftovers),
        entries: leftovers.map(({ id, size_bytes }) => ({
          name: id,
          bytes: size_bytes,
          link: null,
        })),
      },
    ].slice(0, leftovers.length > 0 ? 3 : 2);
  });
  protected readonly canCleanUp = computed(() => {
    const { leftovers = [], build_cache_bytes = 0 } = this.usage.value() ?? {};
    return leftovers.length > 0 || build_cache_bytes > 0;
  });

  protected askToCleanUp(): void {
    const count = this.usage.value()?.leftovers.length ?? 0;
    this.confirmation.ask({
      title: t().storage.cleanUpTitle,
      message: t().storage.cleanUpText(count),
      action: t().storage.cleanUpAction,
      onConfirm: () =>
        this.confirmation.report(
          trackLoading(this.cleaning, this.server.cleanUp()),
          t().storage.cleaned,
          this.usage.reload,
        ),
    });
  }
}
