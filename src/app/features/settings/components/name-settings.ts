import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, pattern, required } from '@angular/forms/signals';
import { AuthService } from '../../../core/auth/auth.service';
import { USERNAME } from '../../../core/auth/username';
import { Button } from '../../../shared/components/button';
import { ErrorView } from '../../../shared/components/error-view';
import { t } from '../../../shared/i18n/i18n';
import { ToastService } from '../../../shared/toast.service';

/** Changes the name of the user. */
@Component({
  selector: 'app-name-settings',
  imports: [Button, ErrorView, FormField, FormRoot],
  host: { class: 'block' },
  template: `
    <form [formRoot]="form" class="max-w-sm space-y-3 px-4 pb-4">
      <div>
        <label for="username" class="field-label">{{ t().auth.username }}</label>
        <input
          id="username"
          type="text"
          autocapitalize="none"
          autocomplete="username"
          aria-describedby="username-hint"
          class="field"
          [formField]="form.username"
          [attr.aria-invalid]="form.username().invalid() && form.username().touched()"
        />
        <p id="username-hint" class="mt-1 text-xs text-muted">{{ t().settings.nameHint }}</p>
      </div>
      @if (error()) {
        <app-error-view [message]="error()" />
      }
      <app-button type="submit" variant="secondary" [loading]="form().submitting()">{{
        t().common.save
      }}</app-button>
    </form>
  `,
})
export class NameSettings {
  protected readonly t = t;
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  protected readonly error = signal('');
  protected readonly form = form(
    signal({ username: this.auth.currentUser()?.username ?? '' }),
    (path) => {
      required(path.username);
      pattern(path.username, USERNAME);
    },
    { submission: { action: () => this.save() } },
  );

  private async save(): Promise<void> {
    this.error.set('');
    try {
      await this.auth.changeUsername(this.form.username().value());
      this.toast.show(t().settings.nameChanged, 'success');
    } catch (error) {
      this.error.set((error as Error).message);
    }
  }
}
