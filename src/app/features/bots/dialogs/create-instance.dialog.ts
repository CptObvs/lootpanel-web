import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input, linkedSignal, output, signal } from '@angular/core';
import { form, FormField, FormRoot } from '@angular/forms/signals';
import { BotSlot } from '../../../shared/components/bot-slot';
import { Button } from '../../../shared/components/button';
import { Modal } from '../../../shared/components/modal';
import { Sprite } from '../../../shared/components/sprite';
import { StorePicker } from '../../../shared/components/store-picker';
import { StreamerInput } from '../../../shared/components/streamer-input';
import { t } from '../../../shared/i18n/i18n';
import {
  botTypeInfo,
  type GameStore,
  type InstanceCreate,
  type Platform,
  PLATFORMS,
  typesOf,
} from '../../../shared/miner-types';
import { DEFAULT_STORES } from '../../../shared/stores';
import { invalidTwitchName, toTwitchName } from '../../../shared/twitch-names';

@Component({
  selector: 'app-create-instance-dialog',
  imports: [
    BotSlot,
    Button,
    FormField,
    FormRoot,
    Modal,
    NgTemplateOutlet,
    Sprite,
    StorePicker,
    StreamerInput,
  ],
  template: `
    <!-- As high for every kind of bot, so that nothing moves while the user chooses. -->
    <dialog
      #dialog
      appModal
      closedby="any"
      aria-labelledby="create-title"
      class="h-[min(43rem,calc(100dvh-2rem))] max-h-none max-w-lg overflow-hidden"
      (close)="close.emit()"
    >
      <form class="flex h-full flex-col gap-4" [formRoot]="form">
        <h2 id="create-title" class="panel-title text-lg">{{ t().twitch.new }}</h2>

        <div class="-mx-5 min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-0.5">
          <div
            class="grid grid-cols-2 gap-3 sm:grid-cols-4"
            role="radiogroup"
            [attr.aria-label]="t().twitch.platform"
          >
            @for (option of platforms; track option) {
              <label class="choice gap-3 p-2.5 sm:h-34 sm:flex-col sm:gap-1.5 sm:text-center">
                <input
                  type="radio"
                  name="platform"
                  class="sr-only"
                  [checked]="option === chosen().platform"
                  (change)="choosePlatform(option)"
                />
                <app-bot-slot class="size-10 sm:size-12" [type]="typesOf(option)[0]" />
                <span class="min-w-0">
                  <span class="block font-semibold">{{ t().platforms[option].name }}</span>
                  <span class="block text-xs text-muted">{{ t().platforms[option].offers }}</span>
                </span>
              </label>
            }
          </div>

          @if (types().length > 1) {
            <div
              class="grid grid-cols-2 gap-3"
              role="radiogroup"
              [attr.aria-label]="t().twitch.subtitle"
            >
              @for (option of types(); track option) {
                <label class="choice h-40 flex-col justify-center gap-2 text-center sm:h-34">
                  <input
                    type="radio"
                    class="sr-only"
                    [value]="option"
                    [formField]="form.minerType"
                  />
                  <ng-container
                    [ngTemplateOutlet]="kind"
                    [ngTemplateOutletContext]="{ $implicit: info(option) }"
                  />
                </label>
              }
            </div>
          } @else {
            <div
              class="flex h-40 flex-col items-center justify-center gap-2 rounded-lg bg-raised p-3 text-center sm:h-34"
            >
              <ng-container
                [ngTemplateOutlet]="kind"
                [ngTemplateOutletContext]="{ $implicit: chosen() }"
              />
            </div>
          }
          <ng-template #kind let-type>
            <span class="flex gap-1">
              @for (sprite of type.collects; track sprite) {
                <app-sprite class="size-8" [name]="sprite" />
              }
            </span>
            <span>
              <span class="block font-semibold">{{ type.kind }}</span>
              <span class="block text-xs text-muted">{{ type.description }}</span>
            </span>
          </ng-template>
          @if (overlaps()) {
            <p class="text-sm text-warn" role="status">{{ t().twitch.overlaps }}</p>
          }
          @if (chosen().hasDrops && !chosen().hasStreamers) {
            <p class="text-muted">{{ t().twitch.gamesLater }}</p>
          }

          @if (chosen().hasStreamers) {
            <div>
              <label for="twitch-username" class="field-label">{{ t().twitch.twitchName }}</label>
              <input
                id="twitch-username"
                type="text"
                autocapitalize="none"
                aria-describedby="login-hint"
                [formField]="form.twitchUsername"
                class="field"
              />
              <p id="login-hint" class="mt-1 text-xs text-muted">{{ t().twitch.loginLater }}</p>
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

          @if (chosen().hasStoreLogins) {
            <app-store-picker [(selected)]="stores" />
          }

          @if (chosen().hasSteamCards) {
            <div>
              <label for="steam-login" class="field-label">{{ t().steam.accountName }}</label>
              <input
                id="steam-login"
                type="text"
                autocapitalize="none"
                autocomplete="off"
                aria-describedby="steam-hint"
                [formField]="form.steamLogin"
                class="field"
              />
              <p id="steam-hint" class="mt-1 text-xs text-muted">{{ t().steam.accountHint }}</p>
            </div>
            <label class="flex cursor-pointer items-start gap-3">
              <input type="checkbox" class="mt-0.5 size-4 shrink-0" [formField]="form.knowsRisk" />
              <span>{{ t().steam.risk }}</span>
            </label>
          }
        </div>

        @if (validationError() || error()) {
          <p class="text-sm break-words text-bad" role="alert">
            {{ validationError() || error() }}
          </p>
        }

        <div class="flex justify-end gap-2">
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
  readonly ownTypes = input.required<string[]>();
  readonly loading = input(false);
  readonly error = input('');
  readonly close = output<void>();
  readonly created = output<InstanceCreate>();

  protected readonly t = t;
  protected readonly platforms = PLATFORMS;
  protected readonly typesOf = typesOf;
  protected readonly info = botTypeInfo;
  protected readonly form = form(
    linkedSignal(() => ({
      minerType: this.type(),
      twitchUsername: '',
      streamers: [] as string[],
      steamLogin: '',
      knowsRisk: false,
    })),
    { submission: { action: async () => this.create() } },
  );
  protected readonly chosen = computed(() => botTypeInfo(this.form.minerType().value()));
  protected readonly types = computed(() => typesOf(this.chosen().platform));
  /** Both types for Twitch claim drops, which few users expect. */
  protected readonly overlaps = computed(() =>
    this.types().some(
      (type) => type !== this.form.minerType().value() && this.ownTypes().includes(type),
    ),
  );
  protected readonly stores = signal<GameStore[]>(DEFAULT_STORES);
  protected readonly validationError = linkedSignal({
    source: () => this.form.minerType().value(),
    computation: () => '',
  });

  protected choosePlatform(platform: Platform): void {
    this.form.minerType().value.set(typesOf(platform)[0]);
  }

  private create(): void {
    this.validationError.set('');
    const { minerType, streamers, twitchUsername, steamLogin, knowsRisk } = this.form().value();
    const body: InstanceCreate = { miner_type: minerType };
    const { hasStreamers, hasSteamCards, hasStoreLogins } = botTypeInfo(minerType);

    if (hasStoreLogins) {
      if (this.stores().length === 0) return this.validationError.set(t().games.chooseStore);
      body.stores = this.stores();
    }
    if (hasSteamCards) {
      body.steam_login = steamLogin.trim();
      if (!body.steam_login) return this.validationError.set(t().steam.accountMissing);
      if (!knowsRisk) return this.validationError.set(t().steam.riskMissing);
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
