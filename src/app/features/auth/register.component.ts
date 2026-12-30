import { Component, inject, input, linkedSignal, signal } from '@angular/core';
import { apply, applyWhen, form, FormField, FormRoot, required } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { newPasswordSchema, passwordRule } from '../../core/auth/password-rules';
import { usernameSchema } from '../../core/auth/username';
import { Button } from '../../shared/components/button';
import { AuthPage, isWrong, noteSchema } from './auth-page';
import { t } from '../../shared/i18n/i18n';

@Component({
  selector: 'app-register',
  imports: [AuthPage, Button, FormField, FormRoot, RouterLink],
  templateUrl: './register.component.html',
})
export class RegisterComponent {
  protected readonly t = t;
  protected readonly passwordRule = passwordRule;
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  /** From an invite link */
  readonly code = input<string>();
  /** Set by the landing page, for those without a code */
  readonly request = input<string>();

  protected readonly error = signal('');
  protected readonly isRequested = signal(false);
  protected readonly form = form(
    linkedSignal(() => ({
      username: '',
      password: '',
      registrationCode: this.code() ?? '',
      hasNoCode: !!this.request(),
      note: '',
    })),
    (path) => {
      apply(path.username, usernameSchema);
      apply(path.password, newPasswordSchema);
      applyWhen(
        path,
        ({ value }) => !value().hasNoCode,
        (invited) => required(invited.registrationCode),
      );
      applyWhen(
        path,
        ({ value }) => value().hasNoCode,
        (request) => apply(request.note, noteSchema),
      );
    },
    { submission: { action: () => this.register() } },
  );

  protected readonly isWrong = isWrong;

  private async register(): Promise<void> {
    this.error.set('');
    try {
      const { username, password, registrationCode, hasNoCode, note } = this.form().value();
      if (hasNoCode) {
        await this.auth.requestAccess(username, password, note);
        this.isRequested.set(true);
        return;
      }
      await this.auth.register(username, password, registrationCode);
      await this.router.navigate(['/']);
    } catch (error) {
      this.error.set((error as Error).message);
    }
  }
}
