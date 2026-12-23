import { Component, inject, input } from '@angular/core';
import { t } from '../i18n/i18n';
import { InstanceList } from '../instance-list';
import type { Instance, KickLogin as Login } from '../miner-types';
import { Button } from './button';
import { QrCode } from './qr-code';

/** Logs a miner in to Kick. Only Kick's app on the phone can confirm that. */
@Component({
  selector: 'app-kick-login',
  imports: [Button, QrCode],
  host: { class: 'block w-full rounded-lg border border-accent-edge bg-accent/15 p-3 text-sm' },
  template: `
    <p class="font-semibold">{{ t().kick.login }}</p>
    @if (login().url; as url) {
      <div class="mt-2 flex flex-wrap items-center gap-4">
        <app-qr-code class="size-32 shrink-0" [value]="url" [label]="t().kick.qrCode" />
        <div class="min-w-0 flex-1 basis-40">
          <p>{{ t().kick.scan }}</p>
          <code class="mt-2 block text-2xl font-bold tracking-widest">{{ login().code }}</code>
          <a [href]="url" target="_blank" rel="noopener" class="link mt-2 inline-block">{{
            t().kick.onThisPhone
          }}</a>
        </div>
      </div>
    } @else {
      <p class="mt-1">{{ t().kick.loginHint }}</p>
      <app-button
        class="mt-3"
        [loading]="list.isBusy(instance().id)"
        (click)="list.startKickLogin(instance().id)"
        >{{ t().kick.getCode }}</app-button
      >
    }
  `,
})
export class KickLogin {
  protected readonly t = t;
  protected readonly list = inject(InstanceList);
  readonly instance = input.required<Instance>();
  readonly login = input.required<Login>();
}
