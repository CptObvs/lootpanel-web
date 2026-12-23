import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { StorePicker } from '../../../shared/components/store-picker';
import { t } from '../../../shared/i18n/i18n';
import { InstanceList } from '../../../shared/instance-list';
import type { FreeGames, GameStore, Instance } from '../../../shared/miner-types';

/** The stores of a bot, with the accounts that are logged in there. */
@Component({
  selector: 'app-stores-setting',
  imports: [StorePicker],
  host: { class: 'block' },
  template: `
    <h2 class="panel-title mb-3">{{ t().games.stores }}</h2>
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
