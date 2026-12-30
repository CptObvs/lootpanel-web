import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StorePicker } from '../../../shared/components/store-picker';
import { t } from '../../../shared/i18n/i18n';
import { InstanceList } from '../../../shared/instance-list';
import type { ClaimSettings, FreeGames, GameStore, Instance } from '../../../shared/miner-types';
import { usesBrowser } from '../../../shared/stores';
import { SavedValue } from '../../../shared/components/saved-value';

const SWITCHES = {
  epic: ['epic_android', 'epic_ios', 'epic_discounts'],
  steam: ['steam_dlcs', 'steam_search'],
  microsoft: ['microsoft_dlcs'],
} as const satisfies Partial<Record<GameStore, (keyof ClaimSettings)[]>>;
/** Whoever has logged in to Epic with the browser of the bot. */
const EPIC_IN_BROWSER = ['epic_dlcs', 'epic_android', 'epic_ios'] as const;
type StoreSwitch =
  (typeof SWITCHES)[keyof typeof SWITCHES][number] | (typeof EPIC_IN_BROWSER)[number];

/** The stores of a bot and what to claim there, with the accounts that are logged in there. */
@Component({
  selector: 'app-stores-setting',
  imports: [RouterLink, SavedValue, StorePicker],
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
      [options]="options"
    />
    <ng-template #options let-store>
      @if (switchesOf(store); as names) {
        <div class="px-2.5 pb-2.5 text-xs">
          @for (name of names; track name) {
            <label
              class="flex cursor-pointer items-center justify-between gap-3 py-1 pointer-coarse:py-2"
            >
              {{ t().storeOptions[name] }}
              <input
                #box
                type="checkbox"
                class="switch"
                role="switch"
                [savedValue]="settings()[name]"
                [disabled]="saving()"
                (change)="saveOption(name, box.checked)"
              />
            </label>
          }
          @if (hintFor(store); as hint) {
            <p class="mt-1 text-muted">{{ hint }}</p>
          }
        </div>
      }
    </ng-template>
    @if (selected().length === 0) {
      <p class="mt-2 text-xs text-bad" role="alert">{{ t().games.chooseStore }}</p>
    }
  `,
})
export class StoresSetting {
  private readonly list = inject(InstanceList);
  readonly instance = input.required<Instance>();
  readonly settings = input.required<ClaimSettings>();
  readonly accounts = input.required<FreeGames['accounts']>();
  protected readonly t = t;
  protected readonly isOwner = computed(() => this.list.isOwn(this.instance()));

  /** Falls back to the saved stores when saving fails. */
  protected readonly selected = linkedSignal(() => {
    this.list.failures();
    return this.instance().stores;
  });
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

  private readonly usesBrowserForEpic = computed(() => usesBrowser(this.instance(), 'epic'));

  /** The context of the template has no type. */
  protected switchesOf(store: GameStore): readonly StoreSwitch[] | undefined {
    if (store === 'epic' && this.usesBrowserForEpic()) return EPIC_IN_BROWSER;
    const switches: Partial<Record<GameStore, readonly StoreSwitch[]>> = SWITCHES;
    return switches[store];
  }

  /** Which DLCs a store hands out, once they are wanted. */
  protected hintFor(store: GameStore): string | undefined {
    const { epic_dlcs, steam_dlcs, microsoft_dlcs } = this.settings();
    const texts = t().storeOptions.dlcHints;
    if (store === 'epic' && epic_dlcs && this.usesBrowserForEpic()) return texts.epic;
    if (store === 'steam' && steam_dlcs) return texts.steam;
    if (store === 'microsoft' && microsoft_dlcs) return texts.microsoft;
    return undefined;
  }

  protected saveOption(name: StoreSwitch, isOn: boolean): void {
    this.list.update(this.instance().id, {
      claim_settings: { ...this.settings(), [name]: isOn },
    });
  }

  protected save(stores: GameStore[]): void {
    if (stores.length > 0) this.list.update(this.instance().id, { stores });
  }
}
