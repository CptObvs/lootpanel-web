import { Component, computed, inject, input, resource } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { API_BASE_URL } from '../../api/config';
import { AuthService } from '../../core/auth/auth.service';
import { waitingStore } from '../../shared/attention';
import { Button } from '../../shared/components/button';
import { ErrorView } from '../../shared/components/error-view';
import { Icon } from '../../shared/components/icon';
import { LoadingView } from '../../shared/components/loading-view';
import { StoreIcon } from '../../shared/components/store-icon';
import { t } from '../../shared/i18n/i18n';
import { InstanceList } from '../../shared/instance-list';
import { InstancesService } from '../../shared/instances.service';
import { storeName } from '../../shared/stores';

/** Takes the user through the logins of a games bot: its browser, and next to it what to do. */
@Component({
  selector: 'app-store-login',
  imports: [Button, ErrorView, Icon, LoadingView, RouterLink, StoreIcon],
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
    const { stores = [], store_logins = [] } = this.instance() ?? {};
    return stores.map((store) => ({
      store,
      state: store_logins.find((login) => login.store === store)?.state,
    }));
  });
  protected readonly waiting = computed(() => {
    const instance = this.instance();
    return instance && waitingStore(instance);
  });
  protected readonly phase = computed(() => {
    const status = this.instance()?.status;
    if (status === 'stopped') return 'stopped';
    if (this.waiting()) return 'waiting';
    const states = this.stores().map(({ state }) => state);
    if (status !== 'running' || states.includes(undefined)) return 'preparing';
    return states.includes('missed') ? 'missed' : 'done';
  });

  /** The address only exists while the bot runs, so the browser is loaded again after a restart. */
  private readonly session = resource({
    params: () => (this.isOwner() && this.instance()?.ui_url) || undefined,
    loader: async ({ params: uiUrl }) => {
      await this.service.openUiSession(this.id());
      return API_BASE_URL + uiUrl;
    },
  });
  protected readonly error = computed(() => this.session.error()?.message);
  protected readonly browserUrl = computed(() =>
    this.session.hasValue() ? this.session.value() : undefined,
  );
  /** Not while the bot is still starting, and not when there is nothing left to do in its browser. */
  protected readonly showsBrowser = computed(
    () =>
      this.phase() === 'waiting' ||
      (this.phase() === 'preparing' && this.stores().some(({ state }) => state)),
  );
  /** Our own server made this address, and Angular wants that confirmed for frames. */
  protected readonly frameUrl = computed(() => {
    const url = this.browserUrl();
    return url && this.sanitizer.bypassSecurityTrustResourceUrl(url);
  });
}
