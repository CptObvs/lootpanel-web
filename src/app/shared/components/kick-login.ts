import { Component, inject, input } from '@angular/core';
import { t } from '../i18n/i18n';
import { InstanceList } from '../instance-list';
import type { Instance, KickLogin as Login } from '../miner-types';
import { Button } from './button';
import { QrCode } from './qr-code';

/** Logs a miner in to Kick: with Kick's app on the phone, or with the session of a browser. */
@Component({
  selector: 'app-kick-login',
  imports: [Button, QrCode],
  host: { class: 'block w-full text-sm' },
  template: `
    <p class="font-semibold">{{ t().kick.login }}</p>
    @if (login().token_failed) {
      <p class="mt-1 text-bad" role="status">{{ t().kick.tokenFailed }}</p>
    }
    @if (login().url; as url) {
      <div class="mt-2 flex flex-wrap items-center gap-4">
        <app-qr-code class="size-32 shrink-0" [value]="url" [label]="t().kick.qrCode" />
        <div class="min-w-0 flex-1 basis-40">
          <p>{{ t().kick.scan }}</p>
          <code class="mt-2 block text-2xl font-bold tracking-widest">{{ login().code }}</code>
          <a
            [href]="url"
            target="_blank"
            rel="noopener"
            class="link mt-2 hidden pointer-coarse:inline-block"
            >{{ t().kick.onThisPhone }}</a
          >
        </div>
      </div>
      <p class="mt-2 text-xs text-muted">{{ t().kick.appLoops }}</p>
    } @else {
      <p class="mt-1">{{ t().kick.loginHint }}</p>
      <app-button
        class="mt-3"
        [loading]="list.isBusy(instance().id)"
        (click)="list.startKickLogin(instance().id)"
        >{{ t().kick.getCode }}</app-button
      >
    }
    <details class="mt-3 border-t border-line pt-3" [open]="login().token_failed">
      <summary class="link w-fit cursor-pointer">{{ t().kick.withToken }}</summary>
      <ol class="mt-2 list-decimal space-y-1 pl-5">
        @for (step of t().kick.tokenSteps; track step) {
          <li>{{ step }}</li>
        }
      </ol>
      <form
        class="mt-3 flex flex-wrap gap-2"
        (submit)="$event.preventDefault(); saveToken(token.value)"
      >
        <input
          #token
          type="password"
          autocomplete="off"
          required
          [attr.aria-label]="t().kick.token"
          placeholder="session_token"
          class="field min-w-0 flex-1 basis-40"
        />
        <app-button type="submit" variant="secondary" [loading]="list.isBusy(instance().id)">{{
          t().common.save
        }}</app-button>
      </form>
      <p class="mt-2 text-xs text-muted">{{ t().kick.tokenHint }}</p>
    </details>
  `,
})
export class KickLogin {
  protected readonly t = t;
  protected readonly list = inject(InstanceList);
  readonly instance = input.required<Instance>();
  readonly login = input.required<Login>();

  protected saveToken(token: string): void {
    this.list.setKickToken(this.instance().id, token.trim());
  }
}
