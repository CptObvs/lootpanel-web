import { Component, computed, inject, input, resource, signal } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { captchaStore, waitingStore } from '../../shared/attention';
import { Button } from '../../shared/components/button';
import { ConfirmDialog } from '../../shared/components/confirm-dialog';
import { ErrorView } from '../../shared/components/error-view';
import { InstanceNotices } from '../../shared/components/instance-notices';
import { LoadingSpinner } from '../../shared/components/loading-spinner';
import { Icon } from '../../shared/components/icon';
import { LoadingView } from '../../shared/components/loading-view';
import { StoreAccountLogin } from '../../shared/components/store-account-login';
import { StoreIcon } from '../../shared/components/store-icon';
import { t } from '../../shared/i18n/i18n';
import { InstanceList } from '../../shared/instance-list';
import type { GameStore, LoginState } from '../../shared/miner-types';
import { STATUS_STYLE } from '../../shared/instance-status';
import { InstancesService } from '../../shared/instances.service';
import { isDirect, storeName } from '../../shared/stores';
import { StoresService } from '../../shared/stores.service';
import { ToastService } from '../../shared/toast.service';

const STATE_COLOR: Record<LoginState, string> = {
  signed_in: 'text-good',
  waiting: 'text-warn',
  captcha: 'text-warn',
  missed: 'text-bad',
  not_needed: 'text-muted',
};

/**
 * Takes the user through the logins of a games bot: in its browser, or in the user's own one where LootPanel claims
 * itself.
 */
@Component({
  selector: 'app-store-login',
  imports: [
    Button,
    ConfirmDialog,
    ErrorView,
    Icon,
    InstanceNotices,
    LoadingSpinner,
    LoadingView,
    RouterLink,
    StoreAccountLogin,
    StoreIcon,
  ],
  templateUrl: './store-login.component.html',
})
export class StoreLoginComponent {
  protected readonly t = t;
  protected readonly storeName = storeName;
  protected readonly isDirect = isDirect;
  protected readonly list = inject(InstanceList);
  private readonly service = inject(InstancesService);
  private readonly storesService = inject(StoresService);
  private readonly toast = inject(ToastService);
  private readonly sanitizer = inject(DomSanitizer);
  readonly id = input.required<string>();

  protected readonly instance = computed(() =>
    this.list.instances().find((instance) => instance.id === this.id()),
  );
  protected readonly isOwner = computed(() => {
    const instance = this.instance();
    return !!instance && this.list.isOwn(instance);
  });
  protected readonly stateColors = STATE_COLOR;
  protected readonly stores = computed(() => {
    const { stores = [], login_store, store_logins = [] } = this.instance() ?? {};
    return stores.map((store) => {
      const login = store_logins.find((login) => login.store === store);
      return {
        store,
        state: store === login_store ? 'waiting' : login?.state,
        isConnected: !!login?.connected,
      };
    });
  });
  protected readonly waiting = computed(() => {
    const instance = this.instance();
    return instance && waitingStore(instance);
  });
  protected readonly hasCaptcha = computed(() => {
    const instance = this.instance();
    return !!instance && !instance.login_store && !!captchaStore(instance);
  });
  /** The stores without a login, apart from the open one. */
  private readonly missing = computed(() =>
    this.stores()
      .filter(({ state }) => !state || !['signed_in', 'waiting', 'captcha'].includes(state))
      .map(({ store }) => store),
  );
  /** The next one for the bot's browser. */
  protected readonly nextInBrowser = computed(() =>
    this.missing().find((store) => !isDirect(store)),
  );
  /** The quick ones first. */
  protected readonly next = computed(() => this.missing().find(isDirect) ?? this.nextInBrowser());
  /** The bot could already claim somewhere. */
  protected readonly canStart = computed(
    () =>
      this.instance()?.status === 'stopped' &&
      this.stores().some(({ state }) => state === 'signed_in'),
  );
  protected readonly connecting = signal<GameStore | undefined>(undefined);
  protected readonly disconnecting = signal<GameStore | undefined>(undefined);
  protected readonly transitional = computed(() => {
    const status = this.instance()?.status;
    return !!status && STATUS_STYLE[status].transitional;
  });
  protected readonly phase = computed(() => {
    if (this.transitional()) return 'opening';
    if (this.waiting()) return 'waiting';
    return this.next() ? 'choose' : 'done';
  });

  /**
   * Loaded again after each start, because every store has a browser of its own. Text, so that other changes of the
   * bot do not interrupt the login.
   */
  private readonly run = computed(() => {
    const { has_web_ui, last_started_at } = this.instance() ?? {};
    return this.isOwner() && this.phase() === 'waiting' && has_web_ui
      ? (last_started_at ?? '')
      : undefined;
  });
  private readonly session = resource({
    params: () => this.run(),
    loader: () => this.service.webUiUrl(this.id()),
  });
  protected readonly error = computed(() => this.session.error()?.message);
  /** Our own server made this address, and Angular wants that confirmed for frames. */
  protected readonly frameUrl = computed(() =>
    this.session.hasValue()
      ? this.sanitizer.bypassSecurityTrustResourceUrl(this.session.value())
      : undefined,
  );

  protected logIn(store: GameStore): void {
    if (isDirect(store)) this.connecting.set(store);
    else this.list.openLogin(this.id(), store);
  }

  /** Nobody creates a bot to leave it off, and logins in its browser start it, too. */
  protected onConnected(store: GameStore): void {
    const isLast = this.missing().every((other) => other === store);
    if (isLast && this.instance()?.status === 'stopped' && !this.instance()?.last_started_at) {
      this.list.control(this.id(), 'start');
    }
  }

  protected disconnect(store: GameStore): void {
    this.storesService
      .disconnect(this.id(), store)
      .catch((error: Error) => this.toast.show(error.message, 'error'));
  }
}
