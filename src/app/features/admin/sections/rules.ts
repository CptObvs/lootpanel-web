import { Component, computed, inject, linkedSignal } from '@angular/core';
import { form, FormField, FormRoot, max, min, required } from '@angular/forms/signals';
import { Button } from '../../../shared/components/button';
import { ErrorView } from '../../../shared/components/error-view';
import { LoadingView } from '../../../shared/components/loading-view';
import { t } from '../../../shared/i18n/i18n';
import { lastingResource } from '../../../shared/lasting-resource';
import { type Settings, ServerService } from '../../../shared/server.service';
import { ToastService } from '../../../shared/toast.service';

type SettingOf<T> = { [K in keyof Settings]: Settings[K] extends T ? K : never }[keyof Settings];
type NumberSetting = SettingOf<number | null>;
type SwitchSetting = SettingOf<boolean>;

/** Same limits as in the backend. */
const LIMITS: Record<NumberSetting, { min: number; max: number }> = {
  max_bots_per_user: { min: 0, max: 100 },
  bot_memory_megabytes: { min: 512, max: 65_536 },
  games_interval_hours: { min: 1, max: 168 },
  backups_to_keep: { min: 1, max: 365 },
};
const NUMBERS = Object.keys(LIMITS) as NumberSetting[];
const SWITCHES: SwitchSetting[] = ['restart_outdated_bots', 'country_lookup'];
/** Empty means that there is no limit. */
const OPTIONAL: NumberSetting = 'bot_memory_megabytes';

/** Shown until the values are loaded. */
const NOT_LOADED: Settings = {
  max_bots_per_user: 0,
  bot_memory_megabytes: null,
  games_interval_hours: 1,
  games_daily_at: null,
  restart_outdated_bots: false,
  backups_to_keep: 1,
  country_lookup: false,
};

/** Settings that apply to everyone. */
@Component({
  selector: 'app-rules',
  imports: [Button, ErrorView, FormField, FormRoot, LoadingView],
  template: `
    @if (saved.error()) {
      <app-error-view [message]="saved.error()" />
    } @else if (!saved.value()) {
      <app-loading-view />
    } @else {
      <form class="panel max-w-2xl divide-y divide-line px-4 text-sm" [formRoot]="form">
        @for (name of numbers; track name) {
          @let field = form[name];
          <div class="grid items-center gap-x-6 gap-y-2 py-4 sm:grid-cols-[1fr_9rem]">
            <div>
              <label [for]="name" class="font-medium">{{ t().rules[name].label }}</label>
              <p [id]="name + '-hint'" class="text-xs text-muted">
                @if (field().invalid()) {
                  <span class="text-bad">{{
                    t().rules.range(limits[name].min, limits[name].max)
                  }}</span>
                } @else {
                  {{ t().rules[name].hint }}
                }
              </p>
            </div>
            <div class="flex items-center gap-2">
              <input
                type="number"
                [id]="name"
                [formField]="field"
                [attr.aria-invalid]="field().invalid()"
                [attr.aria-describedby]="name + '-hint'"
                class="field"
              />
              <span class="w-8 shrink-0 text-xs text-muted">{{ t().rules[name].unit }}</span>
            </div>
          </div>
        }
        <div class="grid items-center gap-x-6 gap-y-2 py-4 sm:grid-cols-[1fr_9rem]">
          <div>
            <label for="games_daily_at" class="font-medium">{{
              t().rules.games_daily_at.label
            }}</label>
            <p id="games_daily_at-hint" class="text-xs text-muted">
              {{ t().rules.games_daily_at.hint }}
            </p>
          </div>
          <input
            #dailyAt
            id="games_daily_at"
            type="time"
            class="field"
            aria-describedby="games_daily_at-hint"
            [value]="form.games_daily_at().value() ?? ''"
            (change)="form.games_daily_at().value.set(dailyAt.value || null)"
          />
        </div>
        @for (name of switches; track name) {
          <label class="flex cursor-pointer items-center justify-between gap-6 py-4">
            <span>
              <span class="font-medium">{{ t().rules[name].label }}</span>
              <span class="block text-xs text-muted">{{ t().rules[name].hint }}</span>
            </span>
            <input type="checkbox" class="size-5 shrink-0" [formField]="form[name]" />
          </label>
        }
        <div class="py-4">
          <app-button type="submit" [disabled]="!hasChanges()" [loading]="form().submitting()">{{
            t().common.save
          }}</app-button>
        </div>
      </form>
    }
  `,
})
export class RulesSection {
  protected readonly t = t;
  protected readonly numbers = NUMBERS;
  protected readonly switches = SWITCHES;
  protected readonly limits = LIMITS;
  private readonly server = inject(ServerService);
  private readonly toast = inject(ToastService);

  protected readonly saved = lastingResource({ loader: () => this.server.settings() });
  protected readonly form = form(
    linkedSignal(() => this.saved.value() ?? NOT_LOADED),
    (path) => {
      for (const name of NUMBERS) {
        min(path[name], LIMITS[name].min);
        max(path[name], LIMITS[name].max);
        if (name !== OPTIONAL) required(path[name]);
      }
    },
    { submission: { action: () => this.save() } },
  );
  protected readonly hasChanges = computed(
    () => JSON.stringify(this.form().value()) !== JSON.stringify(this.saved.value()),
  );

  private async save(): Promise<void> {
    try {
      await this.server.saveSettings(this.form().value());
      this.toast.show(t().bot.saved, 'success');
      this.saved.reload();
    } catch (error) {
      this.toast.showError(error as Error);
    }
  }
}
