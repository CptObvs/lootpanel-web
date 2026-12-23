import { Component, computed, inject, input, resource } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { API_BASE_URL } from '../../api/config';
import { AuthService } from '../../core/auth/auth.service';
import { waitingStore } from '../../shared/attention';
import { Button } from '../../shared/components/button';
import { ErrorView } from '../../shared/components/error-view';
import { InstanceNotices } from '../../shared/components/instance-notices';
import { LoadingSpinner } from '../../shared/components/loading-spinner';
import { Icon } from '../../shared/components/icon';
import { LoadingView } from '../../shared/components/loading-view';
import { StoreIcon } from '../../shared/components/store-icon';
import { t } from '../../shared/i18n/i18n';
import { InstanceList } from '../../shared/instance-list';
import { STATUS_STYLE } from '../../shared/instance-status';
import { InstancesService } from '../../shared/instances.service';
import { storeName } from '../../shared/stores';

const RETRY_MS = 500;
const MAX_TRIES = 60;

/** The container runs a moment before its browser can be seen. */
async function waitUntilReachable(url: string, signal: AbortSignal): Promise<void> {
  for (let tries = 0; tries < MAX_TRIES; tries++) {
    const response = await fetch(url, { credentials: 'include', signal }).catch(() => null);
    if (response?.ok) return;
    signal.throwIfAborted();
    await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
  }
  throw new Error(t().storeLogin.noBrowser);
}

/** Takes the user through the logins of a games bot: its browser, and next to it what to do. */
@Component({
  selector: 'app-store-login',
  imports: [
    Button,
    ErrorView,
    Icon,
    InstanceNotices,
    LoadingSpinner,
    LoadingView,
    RouterLink,
    StoreIcon,
  ],
  templateUrl: './store-login.component.html',
})
export class StoreLoginComponent {
  protected readonly t = t;
  protected readonly storeName = storeName;
  protected readonly list = inject(InstanceList);
  private readonly auth = inject(AuthService);
  private readonly service = inject(InstancesService);
  private readonly sanitizer = inject(DomSanitizer);
  readonly id = input.required<string>();

  protected readonly instance = computed(() =>
    this.list.instances().find((instance) => instance.id === this.id()),
  );
  protected readonly isOwner = computed(
    () => this.instance()?.user_id === this.auth.currentUser()?.id,
  );
  protected readonly stores = computed(() => {
    const { stores = [], login_store, store_logins = [] } = this.instance() ?? {};
    return stores.map((store) => ({
      store,
      state:
        store === login_store
          ? 'waiting'
          : store_logins.find((login) => login.store === store)?.state,
    }));
  });
  protected readonly waiting = computed(() => {
    const instance = this.instance();
    return instance && waitingStore(instance);
  });
  /** The next store without a login, apart from the open one. */
  protected readonly next = computed(
    () => this.stores().find(({ state }) => state !== 'signed_in' && state !== 'waiting')?.store,
  );
  protected readonly transitional = computed(() => {
    const status = this.instance()?.status;
    return !!status && STATUS_STYLE[status].transitional;
  });
  protected readonly phase = computed(() => {
    if (this.transitional()) return 'opening';
    if (this.waiting()) return 'waiting';
    return this.next() ? 'choose' : 'done';
  });

  /** Loaded again after each start, because every store has a browser of its own. */
  private readonly session = resource({
    params: () => {
      const { ui_url, last_started_at } = this.instance() ?? {};
      return this.isOwner() && this.phase() === 'waiting' && ui_url
        ? { url: API_BASE_URL + ui_url, last_started_at }
        : undefined;
    },
    loader: async ({ params: { url }, abortSignal }) => {
      await this.service.openUiSession(this.id());
      await waitUntilReachable(url, abortSignal);
      return url;
    },
  });
  protected readonly error = computed(() => this.session.error()?.message);
  protected readonly browserUrl = computed(() =>
    this.session.hasValue() ? this.session.value() : undefined,
  );
  /** Our own server made this address, and Angular wants that confirmed for frames. */
  protected readonly frameUrl = computed(() => {
    const url = this.browserUrl();
    return url && this.sanitizer.bypassSecurityTrustResourceUrl(url);
  });
}
