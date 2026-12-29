import { Component, input, linkedSignal, output, signal } from '@angular/core';
import { form, FormField, FormRoot } from '@angular/forms/signals';
import { BotSlot } from '../../../shared/components/bot-slot';
import { Button } from '../../../shared/components/button';
import { Modal } from '../../../shared/components/modal';
import { StorePicker } from '../../../shared/components/store-picker';
import { StreamerInput } from '../../../shared/components/streamer-input';
import { t } from '../../../shared/i18n/i18n';
import {
  BOT_TYPE_NAMES,
  botTypeInfo,
  type GameStore,
  type InstanceCreate,
} from '../../../shared/miner-types';
import { DEFAULT_STORES } from '../../../shared/stores';
import { invalidTwitchName, toTwitchName } from '../../../shared/twitch-names';

@Component({
  selector: 'app-create-instance-dialog',
  imports: [BotSlot, Button, FormField, FormRoot, Modal, StorePicker, StreamerInput],
  template: `
    <dialog
      #dialog
      appModal
      closedby="any"
      aria-labelledby="create-title"
      class="max-h-[calc(100%-2rem)]"
      (close)="close.emit()"
    >
      <form class="space-y-4" [formRoot]="form">
        <h2 id="create-title" class="panel-title text-lg">{{ t().twitch.new }}</h2>

        <div
          class="grid grid-cols-2 gap-3"
          role="radiogroup"
          [attr.aria-label]="t().twitch.subtitle"
        >
          @for (option of types; track option) {
            <label
              class="flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-line p-3 text-center transition-colors duration-150 hover:border-line-strong has-checked:border-brand has-checked:bg-raised has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand"
            >
              <input type="radio" class="sr-only" [value]="option" [formField]="form.minerType" />
              <app-bot-slot class="size-16" [type]="option" />
              <span>
                <span class="block font-semibold">{{ info(option).label }}</span>
                <span class="mt-0.5 block text-xs text-muted">{{ info(option).description }}</span>
              </span>
            </label>
          }
        </div>

        @if (info(form.minerType().value()).hasStreamers) {
          <div>
            <label for="twitch-username" class="field-label">{{ t().twitch.twitchName }}</label>
            <input
              id="twitch-username"
              type="text"
              autocapitalize="none"
              [formField]="form.twitchUsername"
              class="field"
            />
          </div>
          <div>
            <label for="streamers" class="field-label">{{ t().twitch.whomToWatch }}</label>
            <app-streamer-input
              inputId="streamers"
              describedBy="streamers-hint"
              [formField]="form.streamers"
            />
            <p id="streamers-hint" class="mt-1 text-xs text-muted">
              {{ t().twitch.streamersHint }}
            </p>
          </div>
        }

        @if (info(form.minerType().value()).hasStoreLogins) {
          <app-store-picker [(selected)]="stores" />
        }

        @if (validationError() || error()) {
          <p class="text-sm break-words text-bad" role="alert">
            {{ validationError() || error() }}
          </p>
        }

        <div class="flex justify-end gap-2 pt-1">
          <app-button variant="secondary" (click)="dialog.close()">{{
            t().common.cancel
          }}</app-button>
          <app-button type="submit" [loading]="loading()">{{ t().twitch.create }}</app-button>
        </div>
      </form>
    </dialog>
  `,
})
export class CreateInstanceDialog {
  /** The type that is chosen first. */
  readonly type = input.required<string>();
  readonly loading = input(false);
  readonly error = input('');
  readonly close = output<void>();
  readonly created = output<InstanceCreate>();

  protected readonly t = t;
  protected readonly types = BOT_TYPE_NAMES;
  protected readonly info = botTypeInfo;
  protected readonly form = form(
    linkedSignal(() => ({
      minerType: this.type(),
      twitchUsername: '',
      streamers: [] as string[],
    })),
    { submission: { action: async () => this.create() } },
  );
  protected readonly stores = signal<GameStore[]>(DEFAULT_STORES);
  protected readonly validationError = linkedSignal({
    source: () => this.form.minerType().value(),
    computation: () => '',
  });

  private create(): void {
    this.validationError.set('');
    const { minerType, streamers, twitchUsername } = this.form().value();
    const body: InstanceCreate = { miner_type: minerType };
    const { hasStreamers, hasStoreLogins } = botTypeInfo(minerType);

    if (hasStoreLogins) {
      if (this.stores().length === 0) return this.validationError.set(t().games.chooseStore);
      body.stores = this.stores();
    }
    if (hasStreamers) {
      const username = toTwitchName(twitchUsername);
      if (!username) return this.validationError.set(t().twitch.twitchNameMissing);
      this.validationError.set(invalidTwitchName([username, ...streamers]));
      if (this.validationError()) return;
      body.twitch_username = username;
      body.streamers = streamers;
    }
    this.created.emit(body);
  }
}
