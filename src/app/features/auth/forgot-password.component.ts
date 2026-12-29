import { Component, inject, signal } from '@angular/core';
import {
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
import { USERNAME } from '../../core/auth/username';
import { Button } from '../../shared/components/button';
import { t } from '../../shared/i18n/i18n';
import { AuthPage } from './auth-page';

const MAX_NOTE_LENGTH = 300;

/** Asks the admins for a new password. */
@Component({
  selector: 'app-forgot-password',
  imports: [AuthPage, Button, FormField, FormRoot, RouterLink],
  templateUrl: './forgot-password.component.html',
})
export class ForgotPasswordComponent {
  protected readonly t = t;
  private readonly auth = inject(AuthService);

  protected readonly error = signal('');
  protected readonly sent = signal(false);
  protected readonly form = form(
    signal({ username: '', note: '' }),
    (path) => {
      required(path.username);
      pattern(path.username, USERNAME);
      required(path.note);
      pattern(path.note, /\S/);
      maxLength(path.note, MAX_NOTE_LENGTH);
    },
    { submission: { action: () => this.send() } },
  );

  protected readonly isWrong = (field: FieldTree<string>) => field().touched() && field().invalid();

  private async send(): Promise<void> {
    this.error.set('');
    const { username, note } = this.form().value();
    try {
      await this.auth.requestPassword(username, note);
      this.sent.set(true);
    } catch (error) {
      this.error.set((error as Error).message);
    }
  }
}
