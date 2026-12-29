import { Component, computed, inject, input, signal } from '@angular/core';
import { t } from '../../../shared/i18n/i18n';
import { InstanceList } from '../../../shared/instance-list';
import type { Instance, PointsSettings } from '../../../shared/miner-types';
import { SavedValue } from '../../../shared/components/saved-value';

const STRATEGIES: PointsSettings['bet_strategy'][] = [
  'smart',
  'most_voted',
  'high_odds',
  'top_bettor',
];
const SWITCHES = ['claim_drops', 'follow_raids', 'join_chat', 'predictions'] as const;
/** Same limits as in the backend. */
const BET_LIMITS = {
  bet_percent: { min: 1, max: 100 },
  bet_max_points: { min: 10, max: 10_000_000 },
  bet_min_balance: { min: 0, max: 10_000_000 },
};
type BetNumber = keyof typeof BET_LIMITS;
const BET_NUMBERS = Object.keys(BET_LIMITS) as BetNumber[];

/** What a points miner does besides watching. Every change is saved at once. */
@Component({
  selector: 'app-points-settings',
  imports: [SavedValue],
  host: { class: 'block' },
  template: `
    <h2 class="panel-title mb-3">{{ t().options.title }}</h2>
    <div class="space-y-4 text-sm">
      @for (name of switches; track name) {
        <label class="flex cursor-pointer items-center justify-between gap-4">
          <span>
            <span class="font-medium">{{ t().options[name].label }}</span>
            @if (t().options[name].hint; as hint) {
              <span class="block text-xs text-muted">{{ hint }}</span>
            }
          </span>
          <input
            #box
            type="checkbox"
            class="switch"
            [savedValue]="settings()[name]"
            [disabled]="saving()"
            (change)="toggle(name, box.checked)"
          />
        </label>
      }
      @if (settings().predictions) {
        <div class="space-y-4 border-l-2 border-line pl-3">
          <div>
            <label for="bet-strategy" class="field-label">{{ t().options.betStrategy }}</label>
            <select
              #strategy
              id="bet-strategy"
              class="field"
              [savedValue]="settings().bet_strategy"
              [disabled]="saving()"
              (change)="saveStrategy(strategy.value)"
            >
              @for (option of strategies; track option) {
                <option [value]="option">
                  {{ t().options.betStrategies[option] }}
                </option>
              }
            </select>
          </div>
          @for (name of betNumbers; track name) {
            @let isInvalid = invalidNumber() === name;
            <div>
              <label [for]="name" class="field-label">{{ t().options[name] }}</label>
              <input
                #number
                type="number"
                class="field"
                required
                [id]="name"
                [min]="limits[name].min"
                [max]="limits[name].max"
                [savedValue]="settings()[name]"
                [disabled]="saving()"
                [attr.aria-invalid]="isInvalid"
                [attr.aria-describedby]="isInvalid ? name + '-error' : null"
                (change)="saveNumber(name, number)"
              />
              @if (isInvalid) {
                <p [id]="name + '-error'" class="mt-1 text-xs text-bad" role="alert">
                  {{ t().rules.range(limits[name].min, limits[name].max) }}
                </p>
              }
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class PointsSettingsForm {
  protected readonly t = t;
  protected readonly strategies = STRATEGIES;
  protected readonly switches = SWITCHES;
  protected readonly betNumbers = BET_NUMBERS;
  protected readonly limits = BET_LIMITS;
  private readonly list = inject(InstanceList);

  readonly instanceId = input.required<Instance['id']>();
  readonly settings = input.required<PointsSettings>();

  protected readonly saving = computed(() => this.list.isBusy(this.instanceId()));
  /** The number that was not saved because it is out of range. */
  protected readonly invalidNumber = signal<BetNumber | null>(null);

  protected toggle(name: (typeof SWITCHES)[number], isOn: boolean): void {
    this.save({ [name]: isOn });
  }

  protected saveStrategy(value: string): void {
    this.save({ bet_strategy: value as PointsSettings['bet_strategy'] });
  }

  protected saveNumber(name: BetNumber, field: HTMLInputElement): void {
    const isValid = field.checkValidity();
    this.invalidNumber.set(isValid ? null : name);
    if (isValid) this.save({ [name]: field.valueAsNumber });
  }

  protected save(changes: Partial<PointsSettings>): void {
    this.list.update(this.instanceId(), { points_settings: { ...this.settings(), ...changes } });
  }
}
