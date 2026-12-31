import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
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
    <div class="mb-1 flex items-baseline justify-between gap-3">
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
      [states]="states()"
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
  protected readonly isOwner = computed(() => this.list.isOwn(this.instance()));

  /** Falls back to the saved stores when saving fails. */
  protected readonly selected = linkedSignal(() => {
    this.list.failures();
    return this.instance().stores;
  });
  protected readonly saving = computed(() => this.list.isBusy(this.instance().id));
  protected readonly states = computed(() =>
    Object.fromEntries(
      this.instance().stores.map((store) => {
        const accounts = this.accounts().filter((account) => account.store === store);
        const names = accounts.map(({ name }) => name).join(', ');
        const state = this.instance().store_logins.find((login) => login.store === store)?.state;
        const isSignedIn = state === 'signed_in' || (!state && !!names);
        const text = state ? t().storeLogin.states[state] : t().games.noLogin;
        return [
          store,
          {
            text: (isSignedIn && names) || text,
            // Before the first start nothing is wrong yet.
            isMissing: !isSignedIn && state !== 'not_needed' && !!this.instance().last_started_at,
          },
        ];
      }),
    ),
  );

  protected save(stores: GameStore[]): void {
    if (stores.length > 0) this.list.update(this.instance().id, { stores });
  }
}
