import { Component, inject, input } from '@angular/core';
import { formatBytes, formatPercent } from '../bytes';
import { InstancesService } from '../instances.service';
import { lastingResource } from '../lasting-resource';
import { pollWhileVisible } from '../polling';

const REFRESH_MS = 10_000;

/** Live CPU and memory usage. Only show it while the instance runs. */
@Component({
  selector: 'app-instance-usage',
  template: `
    <dl class="flex gap-x-3 text-xs tabular-nums text-ink">
      <div class="flex gap-1.5 whitespace-nowrap">
        <dt class="text-muted">CPU</dt>
        <dd>
          @if (stats.value(); as usage) {
            {{ formatPercent(usage.cpu_percent) }}
          } @else {
            …
          }
        </dd>
      </div>
      <div class="flex gap-1.5 whitespace-nowrap">
        <dt class="text-muted">RAM</dt>
        <dd>
          @if (stats.value(); as usage) {
            {{ formatBytes(usage.memory_bytes) }}
            <span class="text-muted">/ {{ formatBytes(usage.memory_limit_bytes) }}</span>
          } @else {
            …
          }
        </dd>
      </div>
    </dl>
  `,
})
export class InstanceUsage {
  private readonly instancesService = inject(InstancesService);

  readonly instanceId = input.required<string>();
  protected readonly stats = lastingResource({
    params: this.instanceId,
    loader: ({ params: id }) => this.instancesService.stats(id),
  });
  protected readonly formatBytes = formatBytes;
  protected readonly formatPercent = formatPercent;

  constructor() {
    pollWhileVisible(this.stats, REFRESH_MS);
  }
}
