import { Component, inject, input } from '@angular/core';
import { t } from '../i18n/i18n';
import { InstanceList } from '../instance-list';
import type { Instance } from '../miner-types';
import { Button } from './button';
import { QrCode } from './qr-code';

/** Logs a bot in with the Steam app. The server sends a new code whenever Steam replaces it. */
@Component({
  selector: 'app-steam-login',
  imports: [Button, QrCode],
  host: { class: 'block w-full text-sm' },
  template: `
    <p class="font-semibold">{{ t().steam.login }}</p>
    @if (instance().steam_state?.qr_url; as url) {
      <div class="mt-2 flex flex-wrap items-center gap-4">
        <app-qr-code class="size-32 shrink-0" [value]="url" [label]="t().steam.qrCode" />
        <div class="min-w-0 flex-1 basis-40">
          <p>{{ t().steam.scan(instance().steam_login ?? '') }}</p>
          <a
            [href]="url"
            target="_blank"
            rel="noopener"
            class="link mt-2 hidden pointer-coarse:inline-block"
            >{{ t().steam.onThisPhone }}</a
          >
        </div>
      </div>
    } @else {
      <p class="mt-1">{{ t().steam.loginHint }}</p>
      <app-button
        class="mt-3"
        [loading]="list.isBusy(instance().id)"
        (click)="list.controlSteam(instance().id, 'login')"
        >{{ t().steam.showCode }}</app-button
      >
    }
  `,
})
export class SteamLogin {
  protected readonly t = t;
  protected readonly list = inject(InstanceList);
  readonly instance = input.required<Instance>();
}
