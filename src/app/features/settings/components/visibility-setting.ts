import { Component, inject, signal } from '@angular/core';
import { AuthService } from '../../../core/auth/auth.service';
import { t } from '../../../shared/i18n/i18n';
import { InstancesService } from '../../../shared/instances.service';
import { trackLoading } from '../../../shared/loading';
import { ToastService } from '../../../shared/toast.service';

/** Whether the others see the user in the leaderboard. Saved at once. */
@Component({
  selector: 'app-visibility-setting',
  template: `
    <label class="flex cursor-pointer items-center justify-between gap-4">
      <span>
        <span class="panel-title block">{{ t().settings.onLeaderboard }}</span>
        <span class="block text-sm text-muted">{{ t().settings.onLeaderboardHint }}</span>
      </span>
      <input
        #box
        type="checkbox"
        class="switch"
        role="switch"
        [checked]="auth.currentUser()?.on_leaderboard ?? true"
        [disabled]="busy()"
        (change)="save(box)"
      />
    </label>
  `,
})
export class VisibilitySetting {
  protected readonly t = t;
  protected readonly auth = inject(AuthService);
  private readonly api = inject(InstancesService);
  private readonly toast = inject(ToastService);
  protected readonly busy = signal(false);

  protected save(box: HTMLInputElement): void {
    trackLoading(
      this.busy,
      this.api.setVisibility(box.checked).then(() => this.auth.fetchMe()),
    ).catch((error: Error) => {
      box.checked = !box.checked;
      this.toast.showError(error);
    });
  }
}
