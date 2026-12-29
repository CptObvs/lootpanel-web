import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { ErrorView } from '../../../shared/components/error-view';
import { FoldedPanel } from '../../../shared/components/folded-panel';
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
  imports: [ErrorView, FoldedPanel, FormField],
  host: { class: 'block' },
  template: `
    @if (log.error()) {
      <app-error-view class="mb-3" [message]="log.error()" />
    }
    <app-folded-panel
      [title]="t().serverLog.title"
      [note]="problems().length > 0 ? t().checks.problems(problems().length) : ''"
    >
      <label class="flex min-h-9 w-fit items-center gap-2 px-4 pb-2 text-sm">
        <input type="checkbox" [formField]="onlyProblems" />
        {{ t().serverLog.onlyProblems }}
      </label>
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
    </app-folded-panel>
  `,
})
export class ServerLog {
  protected readonly t = t;
  protected readonly formatDateTime = formatDateTime;
  protected readonly colors = LEVEL_COLOR;
  private readonly server = inject(ServerService);
  protected readonly log = lastingResource({ loader: () => this.server.log() });
  protected readonly onlyProblems = form(signal(false));
  protected readonly problems = computed(() =>
    (this.log.value() ?? []).filter(({ level }) => level in LEVEL_COLOR),
  );
  protected readonly entries = computed(() =>
    this.onlyProblems().value() ? this.problems() : (this.log.value() ?? []),
  );

  constructor() {
    pollWhileVisible(this.log, REFRESH_MS);
  }
}
