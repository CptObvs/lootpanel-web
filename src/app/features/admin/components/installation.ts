import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { Button } from '../../../shared/components/button';
import { CopyableCode } from '../../../shared/components/copyable-code';
import { ErrorView } from '../../../shared/components/error-view';
import { LoadingSpinner } from '../../../shared/components/loading-spinner';
import { t } from '../../../shared/i18n/i18n';
import { lastingResource } from '../../../shared/lasting-resource';
import { UpdatesService } from '../../../shared/updates.service';
import { Confirmation } from '../confirmation';

const POLL_MS = 3_000;
/** Building takes a few minutes. After this time something is probably wrong. */
const TOO_LONG_MS = 15 * 60 * 1000;

/** Installs a new version of the panel and shows the progress, also while the panel restarts. */
@Component({
  selector: 'app-installation',
  imports: [Button, CopyableCode, ErrorView, LoadingSpinner],
  template: `
    @if (isBusy()) {
      <p class="flex items-center gap-2 font-medium" role="status">
        <app-loading-spinner />
        {{ status.error() ? t().updates.panelRestarts : t().updates.installing }}
      </p>
    } @else if (state() === 'failed') {
      <app-error-view [message]="t().updates.installFailed" />
    }
    @if (state() === 'unavailable' || takesTooLong()) {
      <p class="mb-2">{{ t().updates.installByHand }}</p>
      <app-copyable-code class="flex-wrap" [text]="command" />
    } @else if (state() && !isBusy()) {
      <app-button
        class="mt-3 first:mt-0"
        [variant]="hasUpdate() ? 'primary' : 'secondary'"
        (click)="askToInstall()"
        >{{ hasUpdate() ? t().updates.install : t().updates.reinstall }}</app-button
      >
    }
    @if (log(); as text) {
      <details class="mt-3" [open]="isBusy() || state() === 'failed'">
        <summary class="text-sm text-muted hover:text-ink">{{ t().updates.log }}</summary>
        <pre
          class="mt-2 max-h-72 overflow-auto rounded-md bg-raised p-3 font-mono text-xs whitespace-pre-wrap"
          tabindex="0"
          >{{ text }}</pre>
      </details>
    }
  `,
  host: { class: 'block text-sm' },
})
export class Installation {
  protected readonly t = t;
  private readonly updatesService = inject(UpdatesService);
  private readonly confirmation = inject(Confirmation);
  /** Something new can be installed. */
  readonly hasUpdate = input.required<boolean>();

  protected readonly command =
    'cd /opt/lootpanel && sudo git pull --ff-only && sudo docker compose up -d --build';
  protected readonly status = lastingResource({
    loader: () => this.updatesService.installation(),
  });
  protected readonly state = computed(() => this.status.value()?.state);
  protected readonly log = computed(() => this.status.value()?.log.join('\n'));
  /** Also while the panel is away: the last known state counts then. */
  protected readonly isBusy = computed(() => ['requested', 'running'].includes(this.state() ?? ''));
  protected readonly takesTooLong = signal(false);

  constructor() {
    let wasBusy = false;
    effect((onCleanup) => {
      const isBusy = this.isBusy();
      // The browser still shows the old web app.
      if (wasBusy && this.state() === 'succeeded') window.location.reload();
      wasBusy = isBusy;
      if (!isBusy) return;
      this.takesTooLong.set(false);
      const poll = setInterval(this.status.reload, POLL_MS);
      const alarm = setTimeout(() => this.takesTooLong.set(true), TOO_LONG_MS);
      onCleanup(() => {
        clearInterval(poll);
        clearTimeout(alarm);
      });
    });
  }

  protected askToInstall(): void {
    this.confirmation.ask({
      title: t().updates.installTitle,
      message: t().updates.installText,
      action: t().updates.install,
      variant: 'primary',
      onConfirm: () =>
        this.confirmation.report(
          this.updatesService.install(),
          t().updates.installing,
          this.status.reload,
        ),
    });
  }
}
