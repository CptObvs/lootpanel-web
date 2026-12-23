import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { AuthService } from '../../../core/auth/auth.service';
import {
  CodesService,
  DEFAULT_EXPIRY_HOURS,
  expiryOptions,
  inviteLink,
  sortCodes,
} from '../../../shared/codes.service';
import { ClipboardService } from '../../../shared/clipboard.service';
import { lastingResource } from '../../../shared/lasting-resource';
import { trackLoading } from '../../../shared/loading';
import { Button } from '../../../shared/components/button';
import { Icon } from '../../../shared/components/icon';
import { ExpiryTimer } from '../../../shared/components/expiry-timer';
import { ToastService } from '../../../shared/toast.service';
import { t } from '../../../shared/i18n/i18n';

@Component({
  selector: 'app-invite-codes',
  imports: [Button, ExpiryTimer, FormField, Icon],
  template: `
    <h2 class="panel-title">{{ t().settings.invite }}</h2>
    <p class="mt-1 mb-4 text-sm text-muted">
      {{ t().settings.inviteText }}
    </p>
    @if (hasNoInvites()) {
      <p class="text-sm">{{ t().settings.noInvites }}</p>
    } @else {
      <div class="flex flex-wrap items-end gap-2">
        <label>
          <span class="field-label">{{ t().codes.validFor }}</span>
          <select [formField]="expiresInHours" class="field w-auto pr-8">
            @for (opt of expiryOptions(); track opt.value) {
              <option [value]="opt.value">{{ opt.label }}</option>
            }
          </select>
        </label>
        <app-button variant="secondary" [loading]="generating()" (click)="generateCode()">{{
          t().codes.create
        }}</app-button>
      </div>
    }

    @if (generateError() || codes.error(); as error) {
      <p class="mt-3 text-sm text-bad" role="alert">{{ error }}</p>
    }
    <ul class="mt-3 max-h-64 divide-y divide-line overflow-y-auto text-sm">
      @for (code of sortedCodes(); track code.id) {
        <li class="flex min-h-11 items-center gap-2">
          <div class="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3">
            <code [class.text-muted]="code.used_at || !code.is_valid">{{ code.code }}</code>
            @if (code.used_at) {
              <span class="text-xs text-muted">{{
                t().codes.usedByName(code.used_by ?? null)
              }}</span>
            } @else {
              <app-expiry-timer class="text-xs" [expiresAt]="code.expires_at" />
            }
          </div>
          @if (!code.used_at && code.is_valid) {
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
          }
        </li>
      }
    </ul>
  `,
})
export class InviteCodes {
  protected readonly t = t;
  private readonly toast = inject(ToastService);
  protected readonly clipboard = inject(ClipboardService);
  private readonly codesService = inject(CodesService);

  private readonly auth = inject(AuthService);
  private readonly user = this.auth.currentUser;

  protected readonly hasNoInvites = computed(
    () => !this.auth.can('unlimited') && this.user()?.max_invite_codes === 0,
  );
  protected readonly inviteLink = inviteLink;
  protected readonly expiryOptions = expiryOptions;
  protected readonly codes = lastingResource({ loader: () => this.codesService.list() });
  protected readonly sortedCodes = computed(() => sortCodes(this.codes.value() ?? []));
  protected readonly generating = signal(false);
  protected readonly generateError = signal('');
  protected readonly expiresInHours = form(signal(DEFAULT_EXPIRY_HOURS));

  protected generateCode(): void {
    if (this.generating()) return;
    this.generateError.set('');
    const hours = Number(this.expiresInHours().value());
    trackLoading(this.generating, this.codesService.generate(hours)).then(
      () => {
        this.toast.show(t().codes.created, 'success');
        this.codes.reload();
      },
      (error: Error) => this.generateError.set(error.message),
    );
  }

  protected deleteCode(id: string): void {
    this.codesService.delete(id).then(() => {
      this.toast.show(t().codes.deleted, 'success');
      this.codes.reload();
    }, this.toast.showError);
  }
}
