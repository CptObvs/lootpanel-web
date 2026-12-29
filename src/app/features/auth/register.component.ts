import { Component, inject, input, linkedSignal, signal } from '@angular/core';
import {
  apply,
  applyWhen,
  type FieldTree,
  form,
  FormField,
  FormRoot,
  maxLength,
  pattern,
  required,
} from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { newPasswordSchema, passwordRule } from '../../core/auth/password-rules';
import { USERNAME } from '../../core/auth/username';
import { Button } from '../../shared/components/button';
import { AuthPage } from './auth-page';
import { t } from '../../shared/i18n/i18n';

const MAX_NOTE_LENGTH = 300;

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

  protected readonly error = signal('');
  protected readonly isRequested = signal(false);
  protected readonly form = form(
    linkedSignal(() => ({
      username: '',
      password: '',
      registrationCode: this.code() ?? '',
      hasNoCode: false,
      note: '',
    })),
    (path) => {
      required(path.username);
      pattern(path.username, USERNAME);
      apply(path.password, newPasswordSchema);
      applyWhen(
        path,
        ({ value }) => !value().hasNoCode,
        (invited) => required(invited.registrationCode),
      );
      applyWhen(
        path,
        ({ value }) => value().hasNoCode,
        (request) => {
          required(request.note);
          pattern(request.note, /\S/);
          maxLength(request.note, MAX_NOTE_LENGTH);
        },
      );
    },
    { submission: { action: () => this.register() } },
  );

  protected readonly isWrong = (field: FieldTree<string>) => field().touched() && field().invalid();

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
      await this.router.navigate(['/bots']);
    } catch (error) {
      this.error.set((error as Error).message);
    }
  }
}
