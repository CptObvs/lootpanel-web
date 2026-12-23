import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { ErrorView } from '../../../shared/components/error-view';
import { formatDateTime } from '../../../shared/dates';
import { t } from '../../../shared/i18n/i18n';
import { lastingResource } from '../../../shared/lasting-resource';
import { pollWhileVisible } from '../../../shared/polling';
import { ServerService } from '../../../shared/server.service';

const REFRESH_MS = 10_000;
const LEVEL_COLOR: Record<string, string> = { ERROR: 'text-bad', WARN: 'text-warn' };

/** The latest messages of the backend, including what admins did. */
@Component({
  selector: 'app-server-log',
  imports: [ErrorView, FormField],
  host: { class: 'panel block' },
  template: `
    <div class="flex flex-wrap items-center gap-2 p-4">
      <h2 class="panel-title mr-auto">{{ t().serverLog.title }}</h2>
      <label class="flex min-h-9 items-center gap-2 text-sm">
        <input type="checkbox" [formField]="onlyProblems" />
        {{ t().serverLog.onlyProblems }}
      </label>
    </div>
    @if (log.error()) {
      <app-error-view class="px-4 pb-4" [message]="log.error()" />
    }
    <ol
      class="max-h-96 space-y-1 overflow-y-auto border-t border-line p-4 text-xs"
      tabindex="0"
      [attr.aria-label]="t().serverLog.title"
    >
      @for (entry of entries(); track $index) {
        <li class="gap-3 sm:flex">
          <time class="shrink-0 text-muted tabular-nums sm:w-36" [attr.datetime]="entry.time">{{
            formatDateTime(entry.time)
          }}</time>
          <span
            class="block min-w-0 break-words whitespace-pre-wrap"
            [class]="colors[entry.level]"
            >{{ entry.message }}</span
          >
        </li>
      } @empty {
        <li class="text-muted">{{ t().serverLog.empty }}</li>
      }
    </ol>
  `,
})
export class ServerLog {
  protected readonly t = t;
  protected readonly formatDateTime = formatDateTime;
  protected readonly colors = LEVEL_COLOR;
  private readonly server = inject(ServerService);
  protected readonly log = lastingResource({ loader: () => this.server.log() });
  protected readonly onlyProblems = form(signal(false));
  protected readonly entries = computed(() => {
    const entries = this.log.value() ?? [];
    return this.onlyProblems().value()
      ? entries.filter(({ level }) => level in LEVEL_COLOR)
      : entries;
  });

  constructor() {
    pollWhileVisible(this.log, REFRESH_MS);
  }
}
