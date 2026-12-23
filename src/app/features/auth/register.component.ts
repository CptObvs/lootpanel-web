import { Component, inject, input, linkedSignal, signal } from '@angular/core';
import { apply, type FieldTree, form, FormField, FormRoot, required } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { newPasswordSchema, passwordRule } from '../../core/auth/password-rules';
import { Button } from '../../shared/components/button';
import { AuthPage } from './auth-page';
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

  protected readonly error = signal('');
  protected readonly form = form(
    linkedSignal(() => ({ username: '', password: '', registrationCode: this.code() ?? '' })),
    (path) => {
      required(path.username);
      apply(path.password, newPasswordSchema);
      required(path.registrationCode);
    },
    { submission: { action: () => this.register() } },
  );

  protected readonly isWrong = (field: FieldTree<string>) => field().touched() && field().invalid();

  private async register(): Promise<void> {
    this.error.set('');
    try {
      const { username, password, registrationCode } = this.form().value();
      await this.auth.register(username, password, registrationCode);
      await this.router.navigate(['/twitch']);
    } catch (error) {
      this.error.set((error as Error).message);
    }
  }
}
