import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { apply, form, FormField, FormRoot, required, validate } from '@angular/forms/signals';
import { AuthService } from '../../core/auth/auth.service';
import { newPasswordSchema, passwordRule } from '../../core/auth/password-rules';
import { CodesService } from '../../shared/codes.service';
import { Button } from '../../shared/components/button';
import { ErrorView } from '../../shared/components/error-view';
import { FoldedPanel } from '../../shared/components/folded-panel';
import { Icon } from '../../shared/components/icon';
import { InviteCodes } from '../../shared/components/invite-codes';
import { Preferences } from '../../shared/components/preferences';
import { t } from '../../shared/i18n/i18n';
import { PageHeader } from '../../shared/components/page-header';
import { START_PAGES, setStartPage, startPage } from '../../shared/start-page';
import { NameSettings } from './components/name-settings';
import { VisibilitySetting } from './components/visibility-setting';

const NO_PASSWORDS = { currentPassword: '', newPassword: '', confirmPassword: '' };

@Component({
  selector: 'app-settings',
  imports: [
    Button,
    ErrorView,
    FoldedPanel,
    FormField,
    FormRoot,
    Icon,
    InviteCodes,
    NameSettings,
    PageHeader,
    Preferences,
    RouterLink,
    VisibilitySetting,
  ],
  templateUrl: './settings.component.html',
})
export class SettingsComponent {
  protected readonly t = t;
  protected readonly startPages = START_PAGES;
  protected readonly startPage = startPage;
  protected readonly setStartPage = setStartPage;
  protected readonly auth = inject(AuthService);
  protected readonly codes = inject(CodesService);
  protected readonly passwordFields = computed(
    () =>
      [
        {
          id: 'current-password',
          control: 'currentPassword',
          label: t().settings.currentPassword,
          autocomplete: 'current-password',
          error: t().settings.passwordRequired,
        },
        {
          id: 'new-password',
          control: 'newPassword',
          label: t().settings.newPassword,
          autocomplete: 'new-password',
          error: passwordRule(),
        },
        {
          id: 'confirm-password',
          control: 'confirmPassword',
          label: t().settings.confirmPassword,
          autocomplete: 'new-password',
          error: t().settings.passwordMismatch,
        },
      ] as const,
  );

  protected readonly passwordForm = form(
    signal(NO_PASSWORDS),
    (path) => {
      required(path.currentPassword);
      apply(path.newPassword, newPasswordSchema);
      required(path.confirmPassword);
      validate(path.confirmPassword, ({ value, valueOf }) =>
        value() === valueOf(path.newPassword) ? null : { kind: 'mismatch' },
      );
    },
    { submission: { action: () => this.changePassword() } },
  );
  protected readonly error = signal('');
  protected readonly success = signal(false);

  private async changePassword(): Promise<void> {
    this.error.set('');
    this.success.set(false);
    try {
      const { currentPassword, newPassword } = this.passwordForm().value();
      await this.auth.changePassword(currentPassword, newPassword);
      this.success.set(true);
      this.passwordForm().reset(NO_PASSWORDS);
    } catch (error) {
      this.error.set((error as Error).message);
    }
  }
}
