import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, FormRoot, max, min, required } from '@angular/forms/signals';
import type { User, UserLimits } from '../../../shared/admin.service';
import { Button } from '../../../shared/components/button';
import { Modal } from '../../../shared/components/modal';
import { t } from '../../../shared/i18n/i18n';

/** Same as in the backend. */
const MAX_LIMIT = 1000;

@Component({
  selector: 'app-user-limits-dialog',
  imports: [Button, FormField, FormRoot, Modal],
  template: `
    <dialog #dialog appModal aria-labelledby="limits-title" (close)="close.emit()">
      <form class="space-y-4" [formRoot]="form">
        <h2 id="limits-title" class="panel-title break-words">
          {{ t().admin.limitsTitle(user().username) }}
        </h2>
        <div>
          <label for="limit-bots" class="field-label">{{ t().admin.bots }}</label>
          <input
            id="limit-bots"
            type="number"
            aria-describedby="limit-bots-hint"
            [formField]="form.bots"
            [attr.aria-invalid]="form.bots().invalid()"
            class="field"
          />
          <p id="limit-bots-hint" class="mt-1 text-xs text-muted">{{ t().admin.botLimitHint }}</p>
        </div>
        <div>
          <label for="limit-invites" class="field-label">{{ t().admin.inviteLimit }}</label>
          <input
            id="limit-invites"
            type="number"
            [formField]="form.invites"
            [attr.aria-invalid]="form.invites().invalid()"
            class="field"
          />
        </div>
        @if (form().invalid()) {
          <p class="text-sm text-bad" role="alert">{{ t().rules.range(0, maxLimit) }}</p>
        }
        <div class="flex justify-end gap-2">
          <app-button variant="secondary" (click)="dialog.close()">{{
            t().common.cancel
          }}</app-button>
          <app-button type="submit">{{ t().common.save }}</app-button>
        </div>
      </form>
    </dialog>
  `,
})
export class UserLimitsDialog {
  protected readonly t = t;
  protected readonly maxLimit = MAX_LIMIT;
  readonly user = input.required<User>();
  readonly saved = output<UserLimits>();
  readonly close = output<void>();
  protected readonly form = form(
    linkedSignal<{ bots: number | null; invites: number | null }>(() => ({
      bots: this.user().own_max_bots,
      invites: this.user().max_invite_codes,
    })),
    (path) => {
      min(path.bots, 0);
      max(path.bots, MAX_LIMIT);
      required(path.invites);
      min(path.invites, 0);
      max(path.invites, MAX_LIMIT);
    },
    { submission: { action: async () => this.save() } },
  );

  private save(): void {
    const { bots, invites } = this.form().value();
    this.saved.emit({ max_invite_codes: invites ?? 0, ...(bots !== null && { max_bots: bots }) });
  }
}
