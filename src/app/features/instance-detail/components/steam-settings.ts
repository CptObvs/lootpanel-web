import { Component, computed, inject, input } from '@angular/core';
import { MoreOptions } from '../../../shared/components/more-options';
import { SavedValue } from '../../../shared/components/saved-value';
import { SwitchRow } from '../../../shared/components/switch-row';
import { t } from '../../../shared/i18n/i18n';
import { InstanceList } from '../../../shared/instance-list';
import type { Instance, SteamSettings } from '../../../shared/miner-types';
import { countChanged } from '../../../shared/settings-changes';

const ORDERS: SteamSettings['farming_order'][] = [
  'most_cards',
  'fewest_cards',
  'most_played',
  'least_played',
];
const CARDS = ['skip_refundable', 'skip_unplayed'] as const;
const FREE = ['claim_games', 'claim_extras'] as const;
const MORE = ['show_online', 'cards_at_once'] as const;
const MORE_DEFAULTS = { show_online: false, cards_at_once: false, status_text: null };

/** How a Steam bot collects its cards. Every change is saved at once. */
@Component({
  selector: 'app-steam-settings',
  imports: [MoreOptions, SavedValue, SwitchRow],
  host: { class: 'block space-y-4 text-sm' },
  template: `
    <h2 class="panel-title">{{ t().options.title }}</h2>
    <div>
      <label for="farming-order" class="field-label">{{ t().steam.order }}</label>
      <select
        #order
        id="farming-order"
        class="field"
        [savedValue]="settings().farming_order"
        [disabled]="saving()"
        (change)="save({ farming_order: $any(order.value) })"
      >
        @for (option of orders; track option) {
          <option [value]="option">{{ t().steam.orders[option] }}</option>
        }
      </select>
    </div>
    @for (name of cards; track name) {
      <app-switch-row
        [text]="t().steam.options[name]"
        [value]="settings()[name]"
        [disabled]="saving()"
        (changed)="toggle(name, $event)"
      />
    }
    <div class="space-y-4 border-t border-line pt-4">
      <h3 class="font-semibold">{{ t().steam.free }}</h3>
      @for (name of free; track name) {
        <app-switch-row
          [text]="t().steam.options[name]"
          [value]="settings()[name]"
          [disabled]="saving()"
          (changed)="toggle(name, $event)"
        />
      }
    </div>
    <app-more-options [changed]="changed()">
      @for (name of more; track name) {
        <app-switch-row
          [text]="t().steam.options[name]"
          [value]="settings()[name]"
          [disabled]="saving()"
          (changed)="toggle(name, $event)"
        />
      }
      <div>
        <label for="status-text" class="field-label">{{ t().steam.statusText }}</label>
        <input
          #text
          id="status-text"
          type="text"
          class="field"
          autocomplete="off"
          maxlength="60"
          [placeholder]="t().steam.statusExample"
          [savedValue]="settings().status_text ?? ''"
          [disabled]="saving()"
          (change)="save({ status_text: withoutBraces(text.value) || null })"
        />
        <p class="mt-1 text-xs text-muted">{{ t().steam.statusHint }}</p>
      </div>
    </app-more-options>
  `,
})
export class SteamSettingsForm {
  protected readonly t = t;
  protected readonly orders = ORDERS;
  protected readonly cards = CARDS;
  protected readonly free = FREE;
  protected readonly more = MORE;
  private readonly list = inject(InstanceList);
  readonly instance = input.required<Instance>();
  readonly settings = input.required<SteamSettings>();
  protected readonly saving = computed(() => this.list.isBusy(this.instance().id));

  protected readonly changed = computed(() => countChanged(this.settings(), MORE_DEFAULTS));

  /** ArchiSteamFarm would replace them. */
  protected readonly withoutBraces = (text: string) => text.replace(/[{}]/g, '').trim();

  protected toggle(name: keyof SteamSettings, isOn: boolean): void {
    this.save({ [name]: isOn });
  }

  protected save(changes: Partial<SteamSettings>): void {
    this.list.update(this.instance().id, { steam_settings: { ...this.settings(), ...changes } });
  }
}
