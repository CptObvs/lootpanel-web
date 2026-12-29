import { Component, input, output } from '@angular/core';
import { Button } from '../../../shared/components/button';
import { t } from '../../../shared/i18n/i18n';
import { CopyableCode } from '../../../shared/components/copyable-code';
import { mailLink } from '../../../shared/mail-link';
import { Modal } from '../../../shared/components/modal';

/** Shows a new password. It cannot be displayed again, so a stray Escape does not close the dialog. */
@Component({
  selector: 'app-new-password-dialog',
  imports: [Button, CopyableCode, Modal],
  template: `
    <dialog
      #dialog
      appModal
      aria-labelledby="new-password-title"
      (cancel)="$event.preventDefault()"
      (close)="close.emit()"
    >
      <h2 id="new-password-title" class="panel-title break-words">
        {{ t().admin.newPasswordTitle(username()) }}
      </h2>
      <p class="mt-1 text-muted">
        {{ t().admin.newPasswordText }}
      </p>
      <app-copyable-code class="mt-4" [text]="password()" />
      @if (contact()) {
        <p class="mt-4 text-sm">
          {{ t().admin.accountRequests.sendTo }}
          @if (mailLink(contact()); as link) {
            <a class="link break-all" [href]="link">{{ contact() }}</a>
          } @else {
            <span class="font-medium break-words">{{ contact() }}</span>
          }
        </p>
      }
      <div class="mt-5 flex justify-end">
        <app-button (click)="dialog.close()">{{ t().common.done }}</app-button>
      </div>
    </dialog>
  `,
})
export class NewPasswordDialog {
  protected readonly t = t;
  protected readonly mailLink = mailLink;
  readonly username = input.required<string>();
  readonly password = input.required<string>();
  /** Where the user waits for it */
  readonly contact = input('');
  readonly close = output<void>();
}
