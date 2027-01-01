import { Component, computed, inject, input } from '@angular/core';
import { formatHours, HOURS_PER_DAY } from '../../../shared/dates';
import { t } from '../../../shared/i18n/i18n';
import { InstanceList } from '../../../shared/instance-list';
import type { ClaimSettings, GameStore, Instance } from '../../../shared/miner-types';
import { MoreOptions } from '../../../shared/components/more-options';
import { SavedValue } from '../../../shared/components/saved-value';
import { SwitchRow } from '../../../shared/components/switch-row';
import { countChanged } from '../../../shared/settings-changes';
import { storeName, usesBrowser } from '../../../shared/stores';

const INTERVALS = [6, 12, HOURS_PER_DAY, 48, 72, 168];
const LOGIN_MINUTES = [5, 15, 30, 60, 120];
/** The choices for each store, with the values of a new bot, see ClaimSettings.kt. */
const STORE_OPTIONS = {
  epic: { epic_android: true, epic_ios: true, epic_discounts: false },
  steam: { steam_dlcs: false, steam_search: true },
  microsoft: { microsoft_dlcs: false },
} as const satisfies Partial<Record<GameStore, Partial<ClaimSettings>>>;
type StoreOption = {
  [S in keyof typeof STORE_OPTIONS]: keyof (typeof STORE_OPTIONS)[S];
}[keyof typeof STORE_OPTIONS];
/** Only the bot's browser searches there, LootPanel always does. */
const BROWSER_OPTIONS: StoreOption[] = ['steam_search'];
const BROWSER_DEFAULTS = { login_minutes: 30 };
/** Not an interval, but a time of the day. */
const DAILY = 'daily';
/** Epic Games changes its offers at 17:00 in Central Europe. */
const DEFAULT_TIME = '18:00';

/** When a bot looks for games, what it claims and how it asks for logins. Every change is saved at once. */
@Component({
  selector: 'app-claim-settings',
  imports: [MoreOptions, SavedValue, SwitchRow],
  host: { class: 'block space-y-4 text-sm' },
  template: `
    @if (hasSchedule()) {
      <div>
        <label for="schedule" class="field-label">{{ t().options.interval }}</label>
        <div class="flex gap-2">
          <select
            #schedule
            id="schedule"
            class="field"
            [savedValue]="settings().daily_at ? daily : (chosen() ?? '')"
            [disabled]="saving()"
            (change)="saveSchedule(schedule.value)"
          >
            <option value="">
              {{ label(shortest()) }}
            </option>
            @for (hours of longer(); track hours) {
              <option [value]="hours">
                {{ label(hours) }}
              </option>
            }
            @if (canBeDaily()) {
              <option [value]="daily">
                {{ t().options.dailyAt }}
              </option>
            }
          </select>
          @if (settings().daily_at; as time) {
            <input
              #dailyAt
              type="time"
              class="field w-auto"
              [attr.aria-label]="t().options.time"
              [savedValue]="time"
              [disabled]="saving()"
              (change)="dailyAt.value && save({ daily_at: dailyAt.value })"
            />
          }
        </div>
      </div>
    }
    @if (hasSchedule() || storeOptions().length > 0) {
      <app-more-options [changed]="changed()">
        @for (group of storeOptions(); track group.store) {
          <fieldset class="space-y-3">
            <legend class="mb-2 text-xs text-muted">{{ storeName(group.store) }}</legend>
            @for (name of group.names; track name) {
              <app-switch-row
                [text]="{ label: t().storeOptions[name], hint: hints()[name] ?? '' }"
                [value]="settings()[name]"
                [disabled]="saving()"
                (changed)="saveOption(name, $event)"
              />
            }
          </fieldset>
        }
        @if (hasSchedule()) {
          <div>
            <label for="login-minutes" class="field-label">{{ t().options.loginMinutes }}</label>
            <select
              #loginMinutes
              id="login-minutes"
              class="field"
              [savedValue]="settings().login_minutes"
              [disabled]="saving()"
              (change)="save({ login_minutes: +loginMinutes.value })"
            >
              @for (minutes of loginMinuteOptions; track minutes) {
                <option [value]="minutes">
                  {{ t().options.minutes(minutes) }}
                </option>
              }
            </select>
          </div>
        }
      </app-more-options>
    }
  `,
})
export class ClaimSettingsForm {
  protected readonly t = t;
  protected readonly daily = DAILY;
  protected readonly loginMinuteOptions = LOGIN_MINUTES;
  private readonly list = inject(InstanceList);
  readonly instance = input.required<Instance>();
  readonly settings = input.required<ClaimSettings>();

  protected readonly saving = computed(() => this.list.isBusy(this.instance().id));
  protected readonly storeName = storeName;
  /** Only the bot's browser follows a schedule and waits for logins. */
  protected readonly hasSchedule = computed(() =>
    this.instance().stores.some((store) => usesBrowser(this.instance(), store)),
  );
  protected readonly storeOptions = computed(() =>
    (Object.keys(STORE_OPTIONS) as (keyof typeof STORE_OPTIONS)[])
      .filter((store) => this.instance().stores.includes(store))
      .map((store) => ({
        store,
        names: (Object.keys(STORE_OPTIONS[store]) as StoreOption[]).filter(
          (name) => !BROWSER_OPTIONS.includes(name) || usesBrowser(this.instance(), store),
        ),
      })),
  );
  protected readonly hints = computed<Partial<Record<StoreOption, string>>>(() => {
    const { steam, microsoft } = t().storeOptions.dlcHints;
    return { steam_dlcs: steam, microsoft_dlcs: microsoft };
  });
  protected readonly changed = computed(() => {
    const defaults: Partial<ClaimSettings> = Object.assign(
      {},
      ...Object.values(STORE_OPTIONS),
      BROWSER_DEFAULTS,
    );
    const shown = this.storeOptions().flatMap(({ names }): (keyof ClaimSettings)[] => names);
    if (this.hasSchedule()) shown.push('login_minutes');
    return countChanged<ClaimSettings>(
      this.settings(),
      Object.fromEntries(shown.map((name) => [name, defaults[name]])),
    );
  });
  /** Set by the admin. */
  protected readonly shortest = computed(() => this.instance().shortest_interval_hours ?? 1);
  protected readonly longer = computed(() => INTERVALS.filter((hours) => hours > this.shortest()));
  protected readonly chosen = computed(() =>
    this.longer().find((hours) => hours === this.settings().interval_hours),
  );
  protected readonly canBeDaily = computed(() => this.shortest() <= HOURS_PER_DAY);

  protected label(hours: number): string {
    return t().options.every(formatHours(hours));
  }

  protected saveSchedule(value: string): void {
    const isDaily = value === DAILY;
    this.save({
      daily_at: isDaily ? DEFAULT_TIME : null,
      interval_hours: isDaily || !value ? null : +value,
    });
  }

  protected saveOption(name: StoreOption, isOn: boolean): void {
    this.save({ [name]: isOn });
  }

  protected save(changes: Partial<ClaimSettings>): void {
    this.list.update(this.instance().id, { claim_settings: { ...this.settings(), ...changes } });
  }
}
