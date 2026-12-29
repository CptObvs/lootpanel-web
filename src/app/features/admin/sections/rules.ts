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
  bot_runtime_days: { min: 1, max: 365 },
  games_interval_hours: { min: 1, max: 168 },
  backups_to_keep: { min: 1, max: 365 },
};
const NUMBERS = Object.keys(LIMITS) as NumberSetting[];
const GROUPS: {
  id: 'bots' | 'games' | 'server';
  numbers: NumberSetting[];
  switches: SwitchSetting[];
}[] = [
  {
    id: 'bots',
    numbers: ['max_bots_per_user', 'bot_memory_megabytes', 'bot_runtime_days'],
    switches: ['restart_outdated_bots'],
  },
  { id: 'games', numbers: ['games_interval_hours'], switches: [] },
  { id: 'server', numbers: ['backups_to_keep'], switches: ['country_lookup'] },
];
/** Empty means that there is no limit. */
const OPTIONAL: NumberSetting[] = ['bot_memory_megabytes', 'bot_runtime_days'];

/** Shown until the values are loaded. */
const NOT_LOADED: Settings = {
  max_bots_per_user: 0,
  bot_memory_megabytes: null,
  bot_runtime_days: null,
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
      <form class="max-w-2xl space-y-4 text-sm" [formRoot]="form">
        @for (group of groups; track group.id) {
          <section class="panel divide-y divide-line px-4">
            <h2 class="panel-title py-3">{{ t().rules.groups[group.id] }}</h2>
            @for (name of group.numbers; track name) {
              @let field = form[name];
              <div class="grid items-center gap-x-6 gap-y-2 py-3 sm:grid-cols-[1fr_9rem]">
                <div>
                  <label [for]="name" class="font-medium">{{ t().rules[name].label }}</label>
                  <p
                    [id]="name + '-hint'"
                    class="text-xs"
                    [class]="field().invalid() ? 'text-bad' : 'text-muted'"
                  >
                    {{
                      field().invalid()
                        ? t().rules.range(limits[name].min, limits[name].max)
                        : t().rules[name].hint
                    }}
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
            @if (group.id === 'games') {
              <div class="grid items-center gap-x-6 gap-y-2 py-3 sm:grid-cols-[1fr_9rem]">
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
            }
            @for (name of group.switches; track name) {
              <label class="flex cursor-pointer items-center justify-between gap-6 py-3">
                <span>
                  <span class="font-medium">{{ t().rules[name].label }}</span>
                  <span class="block text-xs text-muted">{{ t().rules[name].hint }}</span>
                </span>
                <input type="checkbox" role="switch" class="switch" [formField]="form[name]" />
              </label>
            }
          </section>
        }
        <app-button type="submit" [disabled]="!hasChanges()" [loading]="form().submitting()">{{
          t().common.save
        }}</app-button>
      </form>
    }
  `,
})
export class RulesSection {
  protected readonly t = t;
  protected readonly groups = GROUPS;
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
        if (!OPTIONAL.includes(name)) required(path[name]);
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
