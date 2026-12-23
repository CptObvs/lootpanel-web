import { Component, inject, signal } from '@angular/core';
import { type FieldTree, form, FormField, FormRoot, required } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { Button } from '../../shared/components/button';
import { AuthPage } from './auth-page';
import { t } from '../../shared/i18n/i18n';

@Component({
  selector: 'app-login',
  imports: [AuthPage, Button, FormField, FormRoot, RouterLink],
  templateUrl: './login.component.html',
})
export class LoginComponent {
  protected readonly t = t;
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly error = signal('');
  protected readonly form = form(
    signal({ username: '', password: '' }),
    (path) => {
      required(path.username);
      required(path.password);
    },
    { submission: { action: () => this.login() } },
  );

  protected readonly isWrong = (field: FieldTree<string>) => field().touched() && field().invalid();

  private async login(): Promise<void> {
    this.error.set('');
    try {
      const { username, password } = this.form().value();
      await this.auth.login(username, password);
      await this.router.navigate(['/twitch']);
    } catch (error) {
      this.error.set((error as Error).message);
    }
  }
}
