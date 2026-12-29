import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { t } from '../../../shared/i18n/i18n';
import { InstanceList } from '../../../shared/instance-list';
import type { Instance, PointsSettings } from '../../../shared/miner-types';
import { formatNumber } from '../../../shared/numbers';
import { SavedValue } from '../../../shared/components/saved-value';

const STRATEGIES: PointsSettings['bet_strategy'][] = [
  'smart',
  'most_voted',
  'high_odds',
  'top_bettor',
];
const SWITCHES = [
  'claim_drops',
  'follow_raids',
  'join_chat',
  'community_goals',
  'predictions',
] as const;
const BET_NUMBERS = {
  bet_max_points: [1_000, 5_000, 10_000, 25_000, 50_000, 100_000, 250_000],
  bet_min_balance: [0, 5_000, 10_000, 20_000, 50_000, 100_000, 250_000],
  bet_max_users: [100, 800, 5_000, 20_000],
};
const SLIDER_DELAY_MS = 500;
type BetNumber = keyof typeof BET_NUMBERS;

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
            role="switch"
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
          <div>
            <label for="bet-percent" class="field-label flex justify-between gap-3">
              {{ t().options.bet_percent }}
              <output for="bet-percent" class="tabular-nums">{{ percent() }} %</output>
            </label>
            <input
              #share
              id="bet-percent"
              type="range"
              class="slider"
              min="1"
              max="100"
              [attr.aria-valuetext]="percent() + ' %'"
              [savedValue]="settings().bet_percent"
              (input)="percent.set(share.valueAsNumber)"
              (change)="savePercent(share.valueAsNumber)"
            />
          </div>
          @for (name of betNumbers; track name) {
            <div>
              <label [for]="name" class="field-label">{{ t().options[name] }}</label>
              <select
                #number
                class="field"
                [id]="name"
                [savedValue]="settings()[name] ?? ''"
                [disabled]="saving()"
                (change)="saveNumber(name, number.value)"
              >
                @for (option of optionsOf(name); track option) {
                  <option [value]="option">{{ formatNumber(option) }}</option>
                }
                @if (name === 'bet_max_users') {
                  <option value="">{{ t().options.anyNumber }}</option>
                }
              </select>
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
  protected readonly formatNumber = formatNumber;
  protected readonly betNumbers = Object.keys(BET_NUMBERS) as BetNumber[];
  private readonly list = inject(InstanceList);

  readonly instanceId = input.required<Instance['id']>();
  readonly settings = input.required<PointsSettings>();

  protected readonly saving = computed(() => this.list.isBusy(this.instanceId()));
  private percentTimer?: ReturnType<typeof setTimeout>;
  /** Follows the slider while it is moved. */
  protected readonly percent = linkedSignal(() => {
    this.list.failures();
    return this.settings().bet_percent;
  });

  /** With the saved number, which may be another one. */
  protected optionsOf(name: BetNumber): number[] {
    const saved = this.settings()[name] ?? BET_NUMBERS[name][0];
    return [...new Set([...BET_NUMBERS[name], saved])].sort((a, b) => a - b);
  }

  protected toggle(name: (typeof SWITCHES)[number], isOn: boolean): void {
    this.save({ [name]: isOn });
  }

  protected saveStrategy(value: string): void {
    this.save({ bet_strategy: value as PointsSettings['bet_strategy'] });
  }

  /** Each arrow key changes the slider, so only its last value is saved. */
  protected savePercent(percent: number): void {
    clearTimeout(this.percentTimer);
    this.percentTimer = setTimeout(() => {
      if (this.saving()) this.savePercent(percent);
      else this.save({ bet_percent: percent });
    }, SLIDER_DELAY_MS);
  }

  protected saveNumber(name: BetNumber, value: string): void {
    this.save({ [name]: value === '' ? null : +value });
  }

  protected save(changes: Partial<PointsSettings>): void {
    this.list.update(this.instanceId(), { points_settings: { ...this.settings(), ...changes } });
  }
}
