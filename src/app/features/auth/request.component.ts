import { Component, computed, inject, input, signal } from '@angular/core';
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
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { newPasswordSchema, passwordRule } from '../../core/auth/password-rules';
import { USERNAME } from '../../core/auth/username';
import { Button } from '../../shared/components/button';
import { t } from '../../shared/i18n/i18n';
import { AuthPage } from './auth-page';

const MAX_NOTE_LENGTH = 300;

/** Asks the admins for an account or for a new password. */
@Component({
  selector: 'app-request',
  imports: [AuthPage, Button, FormField, FormRoot, RouterLink],
  templateUrl: './request.component.html',
})
export class RequestComponent {
  protected readonly t = t;
  protected readonly passwordRule = passwordRule;
  private readonly auth = inject(AuthService);
  /** Part of the route */
  readonly type = input.required<'access' | 'password'>();
  protected readonly texts = computed(() => t().auth.requests[this.type()]);

  protected readonly error = signal('');
  protected readonly sent = signal(false);
  protected readonly form = form(
    signal({ username: '', password: '', note: '' }),
    (path) => {
      required(path.username);
      pattern(path.username, USERNAME);
      applyWhen(
        path,
        () => this.type() === 'access',
        (access) => apply(access.password, newPasswordSchema),
      );
      required(path.note);
      pattern(path.note, /\S/);
      maxLength(path.note, MAX_NOTE_LENGTH);
    },
    { submission: { action: () => this.send() } },
  );

  protected readonly isWrong = (field: FieldTree<string>) => field().touched() && field().invalid();

  private async send(): Promise<void> {
    this.error.set('');
    const { username, password, note } = this.form().value();
    try {
      if (this.type() === 'access') await this.auth.requestAccess(username, password, note);
      else await this.auth.requestPassword(username, note);
      this.sent.set(true);
    } catch (error) {
      this.error.set((error as Error).message);
    }
  }
}
