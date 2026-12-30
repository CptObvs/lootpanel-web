import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { captchaStore, waitingStore, waitsForSteam } from '../attention';
import { t } from '../i18n/i18n';
import { ClipboardService } from '../clipboard.service';
import { InstanceList } from '../instance-list';
import { botTypeInfo, type Instance } from '../miner-types';
import { storeName } from '../stores';
import { Button } from './button';
import { Icon } from './icon';
import { KickLogin } from './kick-login';
import { SteamLogin } from './steam-login';

/** What the user has to do after creating or starting the bot, mostly to log it in. */
@Component({
  selector: 'app-instance-setup',
  imports: [Button, Icon, KickLogin, RouterLink, SteamLogin],
  host: { class: 'flex flex-col items-start gap-3 empty:hidden' },
  template: `
    @if (instance().activation_code; as code) {
      @if (instance().unknown_username) {
        <p class="text-sm font-semibold" role="status">
          {{ t().bot.unknownUsername(instance().twitch_username ?? '') }}
        </p>
      } @else if (isOwner()) {
        <p class="text-sm font-semibold">{{ t().bot.enterCode }}</p>
        <div class="flex flex-wrap items-center gap-x-5 gap-y-3">
          <span class="flex items-center gap-1">
            <code class="text-2xl font-bold tracking-widest select-all">{{ code }}</code>
            <app-button
              variant="ghost"
              [label]="clipboard.copied() === code ? t().common.copied : t().common.copy"
              (click)="clipboard.copy(code)"
              ><app-icon [name]="clipboard.copied() === code ? 'check' : 'copy'"
            /></app-button>
          </span>
          <a
            [href]="instance().activation_url"
            target="_blank"
            rel="noopener"
            class="button button-primary"
            ><app-icon name="external" />{{ t().bot.openTwitch }}</a
          >
        </div>
      } @else {
        <p class="text-sm">{{ t().bot.twitchLoginOfOwner }}</p>
      }
    }
    @if (instance().kick_login; as login) {
      @if (!login.signed_in) {
        @if (isOwner()) {
          <app-kick-login [instance]="instance()" [login]="login" />
        } @else {
          <p class="text-sm">{{ t().kick.loginOfOwner }}</p>
        }
      }
    }
    @if (waitsForSteam()) {
      @if (isOwner()) {
        <app-steam-login [instance]="instance()" />
      } @else {
        <p class="text-sm">{{ t().steam.loginOfOwner }}</p>
      }
    }
    @if (instance().needs_login) {
      <p class="text-sm" [class.font-semibold]="isOwner()" role="status">
        {{ isOwner() ? t().bot.needsTwitchLogin : t().bot.twitchLoginOfOwner }}
      </p>
    }
    @if (mustStart()) {
      <app-button
        [disabled]="list.isBusy(instance().id)"
        (click)="list.control(instance().id, 'start')"
        >{{ t().bot.start }}</app-button
      >
    }
    @if (isOwner()) {
      @if (waitingStore(); as store) {
        <p class="text-sm font-semibold" role="status">
          {{
            hasCaptcha()
              ? t().storeLogin.asksCaptcha(storeName(store))
              : t().storeLogin.waitsFor(storeName(store))
          }}
        </p>
      }
      @if (showsSteps()) {
        <ol class="space-y-1.5 text-sm">
          @for (step of steps(); track step) {
            <li class="flex items-start gap-2">
              @if (steps().length > 1) {
                <span
                  class="grid size-5 shrink-0 place-items-center rounded bg-raised text-xs font-bold"
                  >{{ $index + 1 }}</span
                >
              }
              {{ step }}
            </li>
          }
        </ol>
      }
      @if (missingLogins(); as names) {
        <p class="text-sm">{{ t().storeLogin.missing(names) }}</p>
      }
      @if (opensWebUi() || showsLogin() || showsHide()) {
        <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
          @if (info().hasStoreLogins) {
            @if (showsLogin()) {
              <a
                [routerLink]="['/instances', instance().id, 'login']"
                class="button"
                [class]="mustOpenWebUi() ? 'button-primary' : 'button-secondary'"
                >{{ hasCaptcha() ? t().storeLogin.solve : info().uiLabel }}</a
              >
            }
          } @else if (opensWebUi()) {
            <app-button
              [variant]="mustOpenWebUi() ? 'primary' : 'secondary'"
              (click)="list.openWebUi(instance().id)"
            >
              <app-icon name="external" />{{ info().uiLabel }}
            </app-button>
          }
          @if (showsHide()) {
            <app-button
              variant="ghost"
              [class.-ml-3]="!opensWebUi() && !showsLogin()"
              (click)="finishFirstSteps()"
              >{{ t().bot.hideSteps }}</app-button
            >
          }
        </div>
      }
    }
  `,
})
export class InstanceSetup {
  protected readonly t = t;
  protected readonly list = inject(InstanceList);
  protected readonly clipboard = inject(ClipboardService);

  readonly instance = input.required<Instance>();

  protected readonly storeName = storeName;
  protected readonly waitingStore = computed(() => waitingStore(this.instance()));
  protected readonly waitsForSteam = computed(() => waitsForSteam(this.instance()));
  protected readonly hasCaptcha = computed(() => !!captchaStore(this.instance()));

  /** Admins cannot open the web UIs of others: the pages could steal their login. */
  protected readonly isOwner = computed(() => this.list.isOwn(this.instance()));
  protected readonly info = computed(() => botTypeInfo(this.instance().miner_type));
  /** Games claimers have a login page instead. */
  protected readonly opensWebUi = computed(
    () => this.instance().has_web_ui && !this.info().hasStoreLogins,
  );
  /** Even while the bot is stopped. */
  protected readonly canLogIn = computed(() => this.info().hasStoreLogins && !this.info().removed);
  /** Stores that will not be claimed, as far as the bot has told. */
  private readonly storesWithoutLogin = computed(() => {
    const { stores, store_logins } = this.instance();
    const fine = store_logins.filter(({ state }) => state !== 'missed').map(({ store }) => store);
    return stores.filter((store) => !fine.includes(store));
  });
  /** Their names. Empty while something else explains it. */
  protected readonly missingLogins = computed(() => {
    if (!this.canLogIn() || !this.instance().last_started_at) return '';
    if (this.waitingStore() || this.showsSteps()) return '';
    return this.storesWithoutLogin().map(storeName).join(', ');
  });
  protected readonly showsLogin = computed(
    () => this.canLogIn() && (this.mustOpenWebUi() || this.showsSteps() || !!this.missingLogins()),
  );
  protected readonly steps = computed(() => this.info().firstSteps);
  /** Claimers log in first, which starts them, too. */
  protected readonly mustStart = computed(
    () => this.neverStarted() && !this.canLogIn() && !this.info().removed,
  );
  private readonly storageKey = computed(() => `first-steps-done:${this.instance().id}`);
  private readonly firstStepsDone = linkedSignal(
    () => localStorage.getItem(this.storageKey()) !== null,
  );
  /** During the first run, until the user has hidden them or logged in everywhere. */
  protected readonly showsFirstSteps = computed(
    () =>
      !this.instance().last_stopped_at &&
      !this.firstStepsDone() &&
      !(this.canLogIn() && this.storesWithoutLogin().length === 0),
  );
  protected readonly neverStarted = computed(
    () => this.instance().status === 'stopped' && !this.instance().last_started_at,
  );

  protected readonly showsSteps = computed(() => {
    const { status, activation_code, kick_login, steam_state, needs_login, crashing } =
      this.instance();
    const { removed, firstSteps } = this.info();
    if (removed || crashing || this.waitingStore()) return false;
    if (activation_code || kick_login || steam_state || needs_login) return false;
    if (this.neverStarted()) return this.canLogIn();
    return status === 'running' && firstSteps.length > 0 && this.showsFirstSteps();
  });

  /** With a single step there is nothing to do yet. */
  protected readonly mustOpenWebUi = computed(
    () =>
      !!this.waitingStore() ||
      this.instance().needs_login ||
      (this.showsFirstSteps() && this.info().firstSteps.length > 1),
  );
  protected readonly showsHide = computed(() => this.showsSteps() && !this.neverStarted());

  protected finishFirstSteps(): void {
    localStorage.setItem(this.storageKey(), '');
    this.firstStepsDone.set(true);
  }
}
