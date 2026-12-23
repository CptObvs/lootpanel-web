import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { API_BASE_URL } from '../../api/config';
import { AuthService } from '../../core/auth/auth.service';
import { waitingStore } from '../attention';
import { t } from '../i18n/i18n';
import { InstancesService } from '../instances.service';
import { botTypeInfo, type Instance } from '../miner-types';
import { storeName } from '../stores';
import { ToastService } from '../toast.service';
import { Button } from './button';
import { Icon } from './icon';
import { KickLogin } from './kick-login';

/** What the user has to do after creating or starting the bot, mostly to log it in. */
@Component({
  selector: 'app-instance-setup',
  imports: [Button, Icon, KickLogin, RouterLink],
  host: { class: 'flex flex-col items-start gap-3 empty:hidden' },
  template: `
    @if (instance().activation_code; as code) {
      <div class="w-full rounded-lg border border-accent-edge bg-accent/15 p-3 text-sm">
        @if (isOwner()) {
          <p class="font-semibold">{{ t().bot.twitchLogin }}</p>
          <p class="mt-1">
            <a [href]="instance().activation_url" target="_blank" rel="noopener" class="link">{{
              t().bot.openTwitch
            }}</a>
            {{ t().bot.enterCode }}
          </p>
          <code class="mt-2 block text-2xl font-bold tracking-widest select-all">{{ code }}</code>
        } @else {
          <p>{{ t().bot.twitchLoginOfOwner }}</p>
        }
      </div>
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
    @if (isOwner()) {
      @if (waitingStore(); as store) {
        <p class="text-sm font-semibold" role="status">
          {{ t().storeLogin.waitsFor(storeName(store)) }}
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
      @if (instance().ui_url || showsLogin() || showsHide()) {
        <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
          @if (info().hasStoreLogins) {
            @if (showsLogin()) {
              <a
                [routerLink]="['/instances', instance().id, 'login']"
                class="button"
                [class]="mustOpenWebUi() ? 'button-primary' : 'button-secondary'"
                >{{ info().uiLabel }}</a
              >
            }
          } @else if (instance().ui_url; as uiUrl) {
            <app-button
              [variant]="mustOpenWebUi() ? 'primary' : 'secondary'"
              (click)="openWebUi(uiUrl)"
            >
              <app-icon name="external" />{{ info().uiLabel }}
            </app-button>
          }
          @if (showsHide()) {
            <app-button
              variant="ghost"
              [class.-ml-3]="!instance().ui_url && !showsLogin()"
              (click)="finishFirstSteps()"
              >{{ t().bot.hideSteps }}</app-button
            >
          }
        </div>
        @if (instance().ui_url && !showsSteps() && info().uiHint; as hint) {
          <p class="text-xs text-muted">{{ hint }}</p>
        }
      }
    }
  `,
})
export class InstanceSetup {
  protected readonly t = t;
  private readonly instancesService = inject(InstancesService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  readonly instance = input.required<Instance>();

  protected readonly storeName = storeName;
  protected readonly waitingStore = computed(() => waitingStore(this.instance()));

  /** Admins cannot open the web UIs of others: the pages could steal their login. */
  protected readonly isOwner = computed(
    () => this.auth.currentUser()?.id === this.instance().user_id,
  );
  protected readonly info = computed(() => botTypeInfo(this.instance().miner_type));
  /** Even while the bot is stopped. */
  protected readonly canLogIn = computed(() => this.info().hasStoreLogins && !this.info().removed);
  /** Stores that will not be claimed, as far as the bot has told. Empty while something else explains it. */
  protected readonly missingLogins = computed(() => {
    const { stores, store_logins, last_started_at } = this.instance();
    if (!this.canLogIn() || !last_started_at || this.waitingStore() || this.showsSteps()) return '';
    const fine = store_logins.filter(({ state }) => state !== 'missed').map(({ store }) => store);
    return stores
      .filter((store) => !fine.includes(store))
      .map(storeName)
      .join(', ');
  });
  protected readonly showsLogin = computed(
    () => this.canLogIn() && (this.mustOpenWebUi() || this.showsSteps() || !!this.missingLogins()),
  );
  protected readonly steps = computed(() =>
    this.neverStarted() && !this.canLogIn()
      ? [t().bot.pressStart, ...this.info().firstSteps]
      : this.info().firstSteps,
  );
  private readonly storageKey = computed(() => `first-steps-done:${this.instance().id}`);
  private readonly firstStepsDone = linkedSignal(
    () => localStorage.getItem(this.storageKey()) !== null,
  );
  /** During the first run, until the user has hidden them. */
  protected readonly showsFirstSteps = computed(
    () => !this.instance().last_stopped_at && !this.firstStepsDone(),
  );
  protected readonly neverStarted = computed(
    () => this.instance().status === 'stopped' && !this.instance().last_started_at,
  );

  protected readonly showsSteps = computed(() => {
    const { status, activation_code, kick_login, crashing } = this.instance();
    const { removed, firstSteps } = this.info();
    if (removed || activation_code || kick_login || crashing) return false;
    if (this.neverStarted()) return true;
    return status === 'running' && firstSteps.length > 0 && this.showsFirstSteps();
  });

  /** With a single step there is nothing to do yet. */
  protected readonly mustOpenWebUi = computed(
    () => !!this.waitingStore() || (this.showsFirstSteps() && this.info().firstSteps.length > 1),
  );
  protected readonly showsHide = computed(() => this.showsSteps() && !this.neverStarted());

  protected finishFirstSteps(): void {
    localStorage.setItem(this.storageKey(), '');
    this.firstStepsDone.set(true);
  }

  protected openWebUi(uiUrl: string): void {
    // Pop-up blockers only allow tabs that open directly on a click, i.e. before the request.
    const tab = window.open('', '_blank');
    if (!tab) {
      this.toast.show(t().bot.popupBlocked, 'error');
      return;
    }
    tab.opener = null;
    this.instancesService.openUiSession(this.instance().id).then(
      () => (tab.location.href = API_BASE_URL + uiUrl),
      (error: Error) => {
        tab.close();
        this.toast.showError(error);
      },
    );
  }
}
