import { Component, computed, inject, input } from '@angular/core';
import { SavedValue } from '../../../shared/components/saved-value';
import { t } from '../../../shared/i18n/i18n';
import { InstanceList } from '../../../shared/instance-list';
import type { Instance, SteamSettings } from '../../../shared/miner-types';

const ORDERS: SteamSettings['farming_order'][] = [
  'most_cards',
  'fewest_cards',
  'most_played',
  'least_played',
];
const SWITCHES = ['skip_refundable', 'skip_unplayed', 'show_online', 'cards_at_once'] as const;

/** How a Steam bot collects its cards. Every change is saved at once. */
@Component({
  selector: 'app-steam-settings',
  imports: [SavedValue],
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
    @for (name of switches; track name) {
      <label class="flex cursor-pointer items-center justify-between gap-4">
        <span>
          <span class="font-medium">{{ t().steam.options[name].label }}</span>
          <span class="block text-xs text-muted">{{ t().steam.options[name].hint }}</span>
        </span>
        <input
          #box
          type="checkbox"
          class="switch"
          role="switch"
          [savedValue]="settings()[name]"
          [disabled]="saving()"
          (change)="toggle(name, box.checked)"
        />
      </label>
    }
  `,
})
export class SteamSettingsForm {
  protected readonly t = t;
  protected readonly orders = ORDERS;
  protected readonly switches = SWITCHES;
  private readonly list = inject(InstanceList);
  readonly instance = input.required<Instance>();
  readonly settings = input.required<SteamSettings>();
  protected readonly saving = computed(() => this.list.isBusy(this.instance().id));

  protected toggle(name: (typeof SWITCHES)[number], isOn: boolean): void {
    this.save({ [name]: isOn });
  }

  protected save(changes: Partial<SteamSettings>): void {
    this.list.update(this.instance().id, { steam_settings: { ...this.settings(), ...changes } });
  }
}
