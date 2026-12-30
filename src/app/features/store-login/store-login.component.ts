import { Component, computed, inject, input, resource } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { captchaStore, waitingStore } from '../../shared/attention';
import { StoreOffers } from '../../shared/components/store-offers';
import { Button } from '../../shared/components/button';
import { ErrorView } from '../../shared/components/error-view';
import { InstanceNotices } from '../../shared/components/instance-notices';
import { LoadingSpinner } from '../../shared/components/loading-spinner';
import { Icon } from '../../shared/components/icon';
import { LoadingView } from '../../shared/components/loading-view';
import { StoreIcon } from '../../shared/components/store-icon';
import { t } from '../../shared/i18n/i18n';
import { InstanceList } from '../../shared/instance-list';
import type { LoginState } from '../../shared/miner-types';
import { STATUS_STYLE } from '../../shared/instance-status';
import { InstancesService } from '../../shared/instances.service';
import { storeName } from '../../shared/stores';

const STATE_COLOR: Record<LoginState, string> = {
  signed_in: 'text-good',
  waiting: 'text-warn',
  captcha: 'text-warn',
  missed: 'text-bad',
  not_needed: 'text-muted',
};

/** Takes the user through the logins of a games bot: its browser, and next to it what to do. */
@Component({
  selector: 'app-store-login',
  imports: [
    Button,
    StoreOffers,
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
  private readonly service = inject(InstancesService);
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
  protected readonly hasCaptcha = computed(() => {
    const instance = this.instance();
    return !!instance && !instance.login_store && !!captchaStore(instance);
  });
  /** The next store without a login, apart from the open one. */
  protected readonly next = computed(
    () =>
      this.stores().find(
        ({ state }) => !state || !['signed_in', 'waiting', 'captcha'].includes(state),
      )?.store,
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
}
