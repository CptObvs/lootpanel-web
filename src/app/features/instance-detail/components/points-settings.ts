import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { t } from '../../../shared/i18n/i18n';
import { InstanceList } from '../../../shared/instance-list';
import type { Instance, PointsSettings } from '../../../shared/miner-types';
import { formatNumber } from '../../../shared/numbers';
import { MoreOptions } from '../../../shared/components/more-options';
import { SavedValue } from '../../../shared/components/saved-value';
import { Sprite } from '../../../shared/components/sprite';
import { SwitchRow } from '../../../shared/components/switch-row';
import { countChanged } from '../../../shared/settings-changes';
import type { SpriteName } from '../../../shared/sprites';

const STRATEGIES: PointsSettings['bet_strategy'][] = [
  'smart',
  'most_voted',
  'high_odds',
  'top_bettor',
];
/** What most look for, with its picture. */
const SWITCHES = {
  live_only: 'robot',
  claim_drops: 'parachute',
  predictions: 'dice',
} as const satisfies Partial<Record<keyof PointsSettings, SpriteName>>;
/** As in the backend, see PointsSettings.kt. */
const MORE_DEFAULTS = {
  lightweight: false,
  subscribed_first: false,
  follow_raids: true,
  join_chat: true,
  community_goals: false,
} as const satisfies Partial<PointsSettings>;
/** The small miner can do neither of these. */
const NOT_LIGHTWEIGHT = new Set<Switch>(['predictions', 'join_chat', 'community_goals']);
type MoreSwitch = keyof typeof MORE_DEFAULTS;
type Switch = keyof typeof SWITCHES | MoreSwitch;

type Bets = Pick<PointsSettings, 'bet_strategy' | 'bet_percent' | BetNumber>;
/** Good combinations, so that nobody has to understand every number. */
const BET_PRESETS = {
  careful: {
    bet_strategy: 'smart',
    bet_percent: 2,
    bet_max_points: 5_000,
    bet_min_balance: 50_000,
    bet_max_users: 800,
  },
  balanced: {
    bet_strategy: 'smart',
    bet_percent: 5,
    bet_max_points: 50_000,
    bet_min_balance: 20_000,
    bet_max_users: 800,
  },
  bold: {
    bet_strategy: 'high_odds',
    bet_percent: 15,
    bet_max_points: 250_000,
    bet_min_balance: 10_000,
    bet_max_users: null,
  },
} as const satisfies Record<string, Bets>;
type BetPreset = keyof typeof BET_PRESETS;
const PRESET_NAMES = Object.keys(BET_PRESETS) as BetPreset[];

/** The preset with exactly these settings, if there is one. */
export const presetOf = (settings: Bets): BetPreset | undefined =>
  PRESET_NAMES.find((name) =>
    Object.entries(BET_PRESETS[name]).every(
      ([key, value]) => settings[key as keyof Bets] === value,
    ),
  );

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
  imports: [MoreOptions, SavedValue, Sprite, SwitchRow],
  host: { class: 'block' },
  template: `
    <h2 class="panel-title mb-3">{{ t().options.title }}</h2>
    <div class="space-y-4 text-sm">
      @for (name of switches(); track name) {
        <label class="flex cursor-pointer items-center gap-3">
          <app-sprite
            class="size-8 shrink-0 transition duration-150"
            [class]="settings()[name] ? '' : 'opacity-40 grayscale'"
            [name]="pictures[name]"
          />
          <span class="min-w-0 flex-1">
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
      @if (settings().predictions && !settings().lightweight) {
        <div class="space-y-4 border-t border-line pt-4">
          <div>
            <p id="bet-presets" class="field-label">{{ t().options.betStyle }}</p>
            <div class="segments grid grid-cols-2" role="group" aria-labelledby="bet-presets">
              @for (name of presets; track name) {
                <button
                  type="button"
                  [attr.aria-pressed]="preset() === name"
                  [disabled]="saving()"
                  (click)="choosePreset(name)"
                >
                  {{ t().options.betStyles[name] }}
                </button>
              }
              <button
                type="button"
                [attr.aria-pressed]="preset() === undefined"
                (click)="customBets.set(true)"
              >
                {{ t().options.betStyles.custom }}
              </button>
            </div>
            @if (preset()) {
              <p class="mt-2 text-xs text-muted">
                {{
                  t().options.betSummary(
                    settings().bet_percent,
                    formatNumber(settings().bet_max_points),
                    formatNumber(settings().bet_min_balance)
                  )
                }}
              </p>
            }
          </div>
          @if (!preset()) {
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
          }
        </div>
      }
      <app-more-options [changed]="changed()">
        @for (name of more(); track name) {
          <app-switch-row
            [text]="t().options[name]"
            [value]="settings()[name]"
            [disabled]="saving()"
            (changed)="toggle(name, $event)"
          />
        }
      </app-more-options>
    </div>
  `,
})
export class PointsSettingsForm {
  protected readonly t = t;
  protected readonly strategies = STRATEGIES;
  protected readonly pictures = SWITCHES;
  protected readonly switches = computed(() =>
    this.possible(Object.keys(SWITCHES) as (keyof typeof SWITCHES)[]),
  );
  protected readonly more = computed(() =>
    this.possible(Object.keys(MORE_DEFAULTS) as MoreSwitch[]),
  );
  protected readonly presets = PRESET_NAMES;
  protected readonly formatNumber = formatNumber;
  protected readonly betNumbers = Object.keys(BET_NUMBERS) as BetNumber[];
  private readonly list = inject(InstanceList);

  readonly instanceId = input.required<Instance['id']>();
  readonly settings = input.required<PointsSettings>();

  protected readonly saving = computed(() => this.list.isBusy(this.instanceId()));
  protected readonly changed = computed(() => countChanged(this.settings(), MORE_DEFAULTS));
  /** The user wants to see every number, even if they match a preset. */
  protected readonly customBets = signal(false);
  protected readonly preset = computed(() =>
    this.customBets() ? undefined : presetOf(this.settings()),
  );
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

  private possible<T extends Switch>(names: T[]): T[] {
    return this.settings().lightweight ? names.filter((name) => !NOT_LIGHTWEIGHT.has(name)) : names;
  }

  protected toggle(name: Switch, isOn: boolean): void {
    this.save({ [name]: isOn });
  }

  protected choosePreset(name: BetPreset): void {
    clearTimeout(this.percentTimer);
    this.customBets.set(false);
    this.save(BET_PRESETS[name]);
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
