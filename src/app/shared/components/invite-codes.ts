import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { CodesService, DEFAULT_EXPIRY_HOURS, expiryOptions, inviteLink } from '../codes.service';
import { ClipboardService } from '../clipboard.service';
import { t } from '../i18n/i18n';
import { trackLoading } from '../loading';
import { ToastService } from '../toast.service';
import { Button } from './button';
import { ExpiryTimer } from './expiry-timer';
import { Icon } from './icon';

/** Create an invite code and pass it on. Narrow enough for the sidebar. */
@Component({
  selector: 'app-invite-codes',
  imports: [Button, ExpiryTimer, FormField, Icon],
  host: { class: 'block' },
  template: `
    <div class="flex gap-2">
      <select
        [formField]="expiresInHours"
        class="field min-w-0 flex-1 px-2"
        [attr.aria-label]="t().codes.validFor"
        [title]="t().codes.validFor"
      >
        @for (opt of expiryOptions(); track opt.value) {
          <option [value]="opt.value">{{ opt.label }}</option>
        }
      </select>
      <app-button variant="secondary" [loading]="generating()" (click)="generateCode()">{{
        t().codes.createShort
      }}</app-button>
    </div>
    @if (service.codes.error(); as error) {
      <p class="mt-2 text-xs text-bad" role="alert">{{ error }}</p>
    }
    <ul class="mt-2 max-h-44 overflow-y-auto empty:hidden" [attr.aria-label]="t().admin.invites">
      @for (code of usableCodes(); track code.id) {
        <li class="flex items-center py-1">
          <div class="min-w-0 flex-1 text-xs">
            <code class="block truncate" [title]="code.code">{{ code.code }}</code>
            <app-expiry-timer [expiresAt]="code.expires_at" />
          </div>
          <app-button
            variant="ghost"
            [label]="
              clipboard.copied() === inviteLink(code) ? t().common.copied : t().codes.copyLink
            "
            (click)="clipboard.copy(inviteLink(code))"
            ><app-icon [name]="clipboard.copied() === inviteLink(code) ? 'check' : 'copy'"
          /></app-button>
          <app-button variant="ghost" [label]="t().codes.delete" (click)="deleteCode(code.id)"
            ><app-icon name="trash"
          /></app-button>
        </li>
      }
    </ul>
  `,
})
export class InviteCodes {
  protected readonly t = t;
  private readonly toast = inject(ToastService);
  protected readonly clipboard = inject(ClipboardService);
  protected readonly service = inject(CodesService);

  protected readonly inviteLink = inviteLink;
  protected readonly expiryOptions = expiryOptions;
  protected readonly usableCodes = computed(() =>
    (this.service.codes.value() ?? []).filter((code) => !code.used_at && code.is_valid),
  );
  protected readonly generating = signal(false);
  protected readonly expiresInHours = form(signal(DEFAULT_EXPIRY_HOURS));

  constructor() {
    // Somebody may have used a code meanwhile.
    this.service.codes.reload();
  }

  protected generateCode(): void {
    if (this.generating()) return;
    trackLoading(
      this.generating,
      this.service.generate(Number(this.expiresInHours().value())),
    ).then(() => this.toast.show(t().codes.created, 'success'), this.toast.showError);
  }

  protected deleteCode(id: string): void {
    this.service
      .delete(id)
      .then(() => this.toast.show(t().codes.deleted, 'success'), this.toast.showError);
  }
}
