import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, pattern, required } from '@angular/forms/signals';
import { AuthService } from '../../../core/auth/auth.service';
import { Button } from '../../../shared/components/button';
import { Icon } from '../../../shared/components/icon';
import { trackLoading } from '../../../shared/loading';
import { ToastService } from '../../../shared/toast.service';
import { NotificationsService } from '../notifications.service';
import { t } from '../../../shared/i18n/i18n';

/** Same rule as in the backend. */
const DISCORD_WEBHOOK =
  /^https:\/\/((ptb|canary)\.)?discord(app)?\.com\/api\/webhooks\/\d+\/[\w-]+$/;

@Component({
  selector: 'app-notification-settings',
  imports: [Button, FormField, FormRoot, Icon],
  template: `
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="panel-title">{{ t().settings.discord }}</h2>
      @if (enabled() !== undefined) {
        <span class="tag" [class.text-good]="enabled()">{{
          enabled() ? t().settings.on : t().settings.off
        }}</span>
      }
    </div>
    <p class="text-sm text-muted">{{ t().settings.discordText }}</p>

    @if (enabled()) {
      <div class="mt-3 flex flex-wrap gap-2">
        <app-button variant="secondary" [disabled]="busy()" (click)="sendTest()">{{
          t().settings.test
        }}</app-button>
        <app-button variant="ghost" [disabled]="busy()" (click)="remove()">{{
          t().settings.disconnect
        }}</app-button>
      </div>
    }
    <details class="group mt-3 text-sm">
      <summary
        class="flex min-h-9 w-fit list-none items-center gap-1.5 font-medium hover:text-brand pointer-coarse:min-h-11 [&::-webkit-details-marker]:hidden"
      >
        <app-icon name="chevron-right" class="text-muted group-open:rotate-90" />
        {{ enabled() ? t().settings.changeWebhook : t().settings.setUp }}
      </summary>
      <form class="mt-3" [formRoot]="url">
        <label for="webhook-url" class="field-label">{{ t().settings.webhook }}</label>
        <input
          id="webhook-url"
          type="url"
          autocomplete="off"
          placeholder="https://discord.com/api/webhooks/…"
          aria-describedby="webhook-hint"
          [formField]="url"
          class="field"
        />
        <p id="webhook-hint" class="mt-1 text-xs text-muted">
          {{ t().settings.webhookHint }}
        </p>
        @if (url().dirty() && url().getError('pattern')) {
          <p class="mt-1 text-xs text-bad" role="alert">{{ t().settings.webhookInvalid }}</p>
        }
        <app-button
          class="mt-3"
          type="submit"
          variant="secondary"
          [disabled]="url().invalid() || busy()"
          >{{ t().common.save }}</app-button
        >
      </form>
    </details>
  `,
})
export class NotificationSettings {
  protected readonly t = t;
  private readonly notifications = inject(NotificationsService);
  private readonly toast = inject(ToastService);

  /** Undefined until it is known. */
  protected readonly enabled = signal<boolean | undefined>(undefined);
  protected readonly busy = signal(false);
  protected readonly url = form(
    signal(''),
    (path) => {
      required(path);
      pattern(path, DISCORD_WEBHOOK);
    },
    { submission: { action: () => this.save() } },
  );

  constructor() {
    inject(AuthService)
      .fetchMe()
      .then((user) => this.enabled.set(user.notifications_enabled), this.toast.showError);
  }

  protected remove(): void {
    this.run(this.notifications.removeWebhook(), t().settings.discordOff, () =>
      this.enabled.set(false),
    );
  }

  protected sendTest(): void {
    this.run(this.notifications.sendTest(), t().settings.testSent);
  }

  private save(): Promise<void> {
    return this.run(
      this.notifications.setWebhook(this.url().value()),
      t().settings.discordOn,
      () => {
        this.enabled.set(true);
        this.url().reset('');
      },
    );
  }

  private run(action: Promise<unknown>, success: string, onSuccess = () => {}): Promise<void> {
    return trackLoading(this.busy, action).then(() => {
      this.toast.show(success, 'success');
      onSuccess();
    }, this.toast.showError);
  }
}
