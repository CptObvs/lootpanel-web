import { Component, output, signal } from '@angular/core';
import { form, FormField, FormRoot, pattern, required } from '@angular/forms/signals';
import { USERNAME } from '../../../core/auth/username';
import { Button } from '../../../shared/components/button';
import { Modal } from '../../../shared/components/modal';
import { t } from '../../../shared/i18n/i18n';

/** Asks for the name of a new user. The password is generated. */
@Component({
  selector: 'app-new-user-dialog',
  imports: [Button, FormField, FormRoot, Modal],
  template: `
    <dialog #dialog appModal aria-labelledby="new-user-title" (close)="close.emit()">
      <form class="space-y-4" [formRoot]="form">
        <h2 id="new-user-title" class="panel-title">{{ t().admin.newUser }}</h2>
        <div>
          <label for="new-username" class="field-label">{{ t().auth.username }}</label>
          <input
            id="new-username"
            type="text"
            autocapitalize="none"
            autocomplete="off"
            aria-describedby="new-username-hint"
            [formField]="form.username"
            [attr.aria-invalid]="form.username().invalid() && form.username().touched()"
            class="field"
          />
          <p id="new-username-hint" class="mt-1 text-xs text-muted">
            {{ t().admin.newUserHint }}
          </p>
        </div>
        <div class="flex justify-end gap-2">
          <app-button variant="secondary" (click)="dialog.close()">{{
            t().common.cancel
          }}</app-button>
          <app-button type="submit">{{ t().admin.create }}</app-button>
        </div>
      </form>
    </dialog>
  `,
})
export class NewUserDialog {
  protected readonly t = t;
  readonly created = output<string>();
  readonly close = output<void>();
  protected readonly form = form(
    signal({ username: '' }),
    (path) => {
      required(path.username);
      pattern(path.username, USERNAME);
    },
    { submission: { action: async (field) => this.created.emit(field.username().value()) } },
  );
}
