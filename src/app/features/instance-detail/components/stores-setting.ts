import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { StorePicker } from '../../../shared/components/store-picker';
import { t } from '../../../shared/i18n/i18n';
import { InstanceList } from '../../../shared/instance-list';
import type { FreeGames, GameStore, Instance } from '../../../shared/miner-types';

/** The stores of a bot, with the accounts that are logged in there. */
@Component({
  selector: 'app-stores-setting',
  imports: [RouterLink, StorePicker],
  host: { class: 'block' },
  template: `
    <div class="mb-3 flex items-baseline justify-between gap-3">
      <h2 class="panel-title">{{ t().games.stores }}</h2>
      @if (isOwner()) {
        <a [routerLink]="['/instances', instance().id, 'login']" class="link text-sm">{{
          t().storeLogin.manage
        }}</a>
      }
    </div>
    <app-store-picker
      [(selected)]="selected"
      (selectedChange)="save($event)"
      [details]="accountNames()"
      [disabled]="saving()"
    />
    @if (selected().length === 0) {
      <p class="mt-2 text-xs text-bad" role="alert">{{ t().games.chooseStore }}</p>
    }
  `,
})
export class StoresSetting {
  private readonly list = inject(InstanceList);
  readonly instance = input.required<Instance>();
  readonly accounts = input.required<FreeGames['accounts']>();
  protected readonly t = t;
  private readonly auth = inject(AuthService);
  protected readonly isOwner = computed(
    () => this.auth.currentUser()?.id === this.instance().user_id,
  );

  /** Falls back to the saved stores when saving fails, because the instance is loaded again. */
  protected readonly selected = linkedSignal(() => this.instance().stores);
  protected readonly saving = computed(() => this.list.isBusy(this.instance().id));
  protected readonly accountNames = computed(() =>
    Object.fromEntries(
      this.instance().stores.map((store) => {
        const accounts = this.accounts().filter((account) => account.store === store);
        const names = accounts.map(({ name }) => name).join(', ');
        const state = this.instance().store_logins.find((login) => login.store === store)?.state;
        if (names && (!state || state === 'signed_in')) return [store, names];
        return [store, state ? t().storeLogin.states[state] : t().games.noLogin];
      }),
    ),
  );

  protected save(stores: GameStore[]): void {
    if (stores.length > 0) this.list.update(this.instance().id, { stores });
  }
}
