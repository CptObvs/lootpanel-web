import { Component, input, output, signal } from '@angular/core';
import { t } from '../i18n/i18n';
import { Button } from './button';
import { Modal } from './modal';

/** The second click of a double click must not hit what is behind the dialog. */
const CLOSE_DELAY_MS = 400;

/** Asks before an action with consequences. Render it only while the question is open. */
@Component({
  selector: 'app-confirm-dialog',
  imports: [Button, Modal],
  template: `
    <dialog
      #dialog
      appModal
      role="alertdialog"
      aria-labelledby="confirm-title"
      aria-describedby="confirm-message"
      (close)="close.emit()"
    >
      <h2 id="confirm-title" class="panel-title break-words">{{ title() }}</h2>
      <p id="confirm-message" class="mt-1 break-words text-muted">{{ message() }}</p>
      <ng-content />
      <div class="mt-5 flex justify-end gap-2">
        <app-button variant="secondary" (click)="dialog.close()">{{
          t().common.cancel
        }}</app-button>
        <app-button [variant]="variant()" [loading]="isConfirmed()" (click)="confirm(dialog)">{{
          action()
        }}</app-button>
      </div>
    </dialog>
  `,
})
export class ConfirmDialog {
  protected readonly t = t;
  readonly title = input.required<string>();
  readonly message = input.required<string>();
  /** Text of the button that confirms. */
  readonly action = input.required<string>();
  readonly variant = input<'primary' | 'danger'>('danger');
  readonly confirmed = output<void>();
  readonly close = output<void>();
  protected readonly isConfirmed = signal(false);

  protected confirm(dialog: HTMLDialogElement): void {
    if (this.isConfirmed()) return;
    this.isConfirmed.set(true);
    this.confirmed.emit();
    setTimeout(() => dialog.close(), CLOSE_DELAY_MS);
  }
}
