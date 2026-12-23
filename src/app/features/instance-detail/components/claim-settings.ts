import { Component, computed, inject, input } from '@angular/core';
import { t } from '../../../shared/i18n/i18n';
import { InstanceList } from '../../../shared/instance-list';
import type { ClaimSettings, Instance } from '../../../shared/miner-types';

const HOURS_PER_DAY = 24;
const INTERVALS = [6, 12, HOURS_PER_DAY, 48, 72, 168];
const LOGIN_MINUTES = [5, 15, 30, 60, 120];
type Switch = 'claim_dlcs' | 'claim_mobile_games' | 'login_messages';
/** Not an interval, but a time of the day. */
const DAILY = 'daily';
/** Epic Games changes its offers at 17:00 in Central Europe. */
const DEFAULT_TIME = '18:00';

/** When a bot looks for games, and for what. Every change is saved at once. */
@Component({
  selector: 'app-claim-settings',
  host: { class: 'block space-y-4 text-sm' },
  template: `
    <div>
      <label for="schedule" class="field-label">{{ t().options.interval }}</label>
      <div class="flex gap-2">
        <select
          #schedule
          id="schedule"
          class="field"
          [disabled]="saving()"
          (change)="saveSchedule(schedule.value)"
        >
          <option value="" [selected]="!settings().daily_at && !chosen()">
            {{ label(shortest()) }}
          </option>
          @for (hours of longer(); track hours) {
            <option [value]="hours" [selected]="!settings().daily_at && hours === chosen()">
              {{ label(hours) }}
            </option>
          }
          @if (canBeDaily()) {
            <option [value]="daily" [selected]="!!settings().daily_at">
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
            [value]="time"
            [disabled]="saving()"
            (change)="dailyAt.value && save({ daily_at: dailyAt.value })"
          />
        }
      </div>
    </div>
    @for (name of switches(); track name) {
      <label class="flex cursor-pointer items-center justify-between gap-4">
        <span>
          <span class="font-medium">{{ t().options[name].label }}</span>
          <span class="block text-xs text-muted">{{ t().options[name].hint }}</span>
        </span>
        <input
          #box
          type="checkbox"
          class="size-5 shrink-0"
          [checked]="settings()[name]"
          [disabled]="saving()"
          (change)="toggle(name, box.checked)"
        />
      </label>
    }
    <div>
      <label for="login-minutes" class="field-label">{{ t().options.loginMinutes }}</label>
      <select
        #loginMinutes
        id="login-minutes"
        class="field"
        aria-describedby="login-minutes-hint"
        [disabled]="saving()"
        (change)="save({ login_minutes: +loginMinutes.value })"
      >
        @for (minutes of loginMinuteOptions; track minutes) {
          <option [value]="minutes" [selected]="minutes === settings().login_minutes">
            {{ t().options.minutes(minutes) }}
          </option>
        }
      </select>
      <p id="login-minutes-hint" class="mt-1 text-xs text-muted">
        {{ t().options.loginMinutesHint }}
      </p>
    </div>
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
  /** Set by the admin. */
  protected readonly shortest = computed(() => this.instance().shortest_interval_hours ?? 1);
  protected readonly longer = computed(() => INTERVALS.filter((hours) => hours > this.shortest()));
  protected readonly chosen = computed(() =>
    this.longer().find((hours) => hours === this.settings().interval_hours),
  );
  protected readonly switches = computed((): Switch[] =>
    this.instance().stores.includes('epic')
      ? ['claim_dlcs', 'claim_mobile_games', 'login_messages']
      : ['claim_dlcs', 'login_messages'],
  );
  protected readonly canBeDaily = computed(() => this.shortest() <= HOURS_PER_DAY);

  protected label(hours: number): string {
    const isWholeDays = hours > HOURS_PER_DAY && hours % HOURS_PER_DAY === 0;
    return t().options.every(
      isWholeDays ? t().codes.days(hours / HOURS_PER_DAY) : t().codes.hours(hours),
    );
  }

  protected saveSchedule(value: string): void {
    const isDaily = value === DAILY;
    this.save({
      daily_at: isDaily ? DEFAULT_TIME : null,
      interval_hours: isDaily || !value ? null : +value,
    });
  }

  protected toggle(name: Switch, isOn: boolean): void {
    this.save({ [name]: isOn });
  }

  protected save(changes: Partial<ClaimSettings>): void {
    this.list.update(this.instance().id, { claim_settings: { ...this.settings(), ...changes } });
  }
}
