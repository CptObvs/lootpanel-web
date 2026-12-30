import { Component, computed, inject, input } from '@angular/core';
import { MoreOptions } from '../../../shared/components/more-options';
import { SavedValue } from '../../../shared/components/saved-value';
import { SwitchRow } from '../../../shared/components/switch-row';
import { t } from '../../../shared/i18n/i18n';
import { InstanceList } from '../../../shared/instance-list';
import type { Instance, KickSettings } from '../../../shared/miner-types';
import { countChanged } from '../../../shared/settings-changes';

const UNLINKED: KickSettings['unlinked_campaigns'][] = ['include', 'last', 'skip'];
const ORDERS = ['ending_soonest', 'lowest_availability'] as const;
const DEFAULT_ORDER = ORDERS[0];
const DEFAULTS: KickSettings = {
  unlinked_campaigns: 'include',
  skip_subscriptions: false,
  claim_challenges: true,
};

/** What few users of a Kick miner need. Every change is saved at once. */
@Component({
  selector: 'app-kick-settings',
  imports: [MoreOptions, SavedValue, SwitchRow],
  host: { class: 'block text-sm' },
  template: `
    <app-more-options [changed]="changed()">
      @if (usesOrder()) {
        <div>
          <label for="drops-order" class="field-label">{{ t().kick.order }}</label>
          <select
            #order
            id="drops-order"
            class="field"
            [savedValue]="savedOrder()"
            [disabled]="saving()"
            (change)="saveOrder(order.value)"
          >
            @for (option of orders; track option) {
              <option [value]="option">{{ t().kick.orders[option] }}</option>
            }
          </select>
        </div>
      }
      <div>
        <label for="unlinked" class="field-label">{{ t().kick.unlinked }}</label>
        <select
          #unlinked
          id="unlinked"
          class="field"
          [savedValue]="settings().unlinked_campaigns"
          [disabled]="saving()"
          (change)="save({ unlinked_campaigns: $any(unlinked.value) })"
        >
          @for (option of options; track option) {
            <option [value]="option">{{ t().kick.unlinkedOptions[option] }}</option>
          }
        </select>
        <p class="mt-1 text-xs text-muted">{{ t().kick.unlinkedHint }}</p>
      </div>
      <app-switch-row
        [text]="t().kick.skip_subscriptions"
        [value]="settings().skip_subscriptions"
        [disabled]="saving()"
        (changed)="save({ skip_subscriptions: $event })"
      />
      <app-switch-row
        [text]="t().kick.claim_challenges"
        [value]="settings().claim_challenges"
        [disabled]="saving()"
        (changed)="save({ claim_challenges: $event })"
      />
    </app-more-options>
  `,
})
export class KickSettingsForm {
  protected readonly t = t;
  protected readonly options = UNLINKED;
  protected readonly orders = ORDERS;
  private readonly list = inject(InstanceList);
  readonly instance = input.required<Instance>();
  readonly settings = input.required<KickSettings>();
  protected readonly saving = computed(() => this.list.isBusy(this.instance().id));
  /** A list of games has an order of its own. */
  protected readonly usesOrder = computed(
    () => this.instance().games.length === 0 || !!this.instance().skip_games,
  );
  protected readonly savedOrder = computed(() => this.instance().drops_order ?? DEFAULT_ORDER);
  protected readonly changed = computed(
    () =>
      countChanged(this.settings(), DEFAULTS) +
      (this.usesOrder() && this.savedOrder() !== DEFAULT_ORDER ? 1 : 0),
  );

  protected saveOrder(value: string): void {
    this.list.update(this.instance().id, { drops_order: value as (typeof ORDERS)[number] });
  }

  protected save(changes: Partial<KickSettings>): void {
    this.list.update(this.instance().id, { kick_settings: { ...this.settings(), ...changes } });
  }
}
