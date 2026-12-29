import { Component, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';
import { ErrorView } from '../../shared/components/error-view';
import { LoadingView } from '../../shared/components/loading-view';
import { PageHeader } from '../../shared/components/page-header';
import { t } from '../../shared/i18n/i18n';
import { InstancesService } from '../../shared/instances.service';
import { lastingResource } from '../../shared/lasting-resource';
import { formatNumber } from '../../shared/numbers';

const VALUES = ['games', 'drops', 'points'] as const;
const PERIODS = ['last_thirty_days', 'total'] as const;

/** Compares what the bots of all users have collected. */
@Component({
  selector: 'app-leaderboard',
  imports: [ErrorView, LoadingView, PageHeader],
  template: `
    <app-page-header [title]="t().nav.leaderboard" [description]="t().leaderboard.description" />
    @if (entries.value()) {
      <div class="mb-4 flex flex-wrap gap-2">
        <div class="segments" role="group" [attr.aria-label]="t().leaderboard.sortBy">
          @for (option of values; track option) {
            <button
              type="button"
              [attr.aria-pressed]="value() === option"
              (click)="value.set(option)"
            >
              {{ t().leaderboard.values[option] }}
            </button>
          }
        </div>
        <div class="segments" role="group" [attr.aria-label]="t().leaderboard.period">
          @for (option of periods; track option) {
            <button
              type="button"
              [attr.aria-pressed]="period() === option"
              (click)="period.set(option)"
            >
              {{ t().leaderboard.periods[option] }}
            </button>
          }
        </div>
      </div>
      @if (rows().length > 0) {
        <div class="panel max-w-4xl overflow-hidden">
          <table class="data-table">
            <thead>
              <tr>
                <th class="w-16">{{ t().leaderboard.rank }}</th>
                <th>{{ t().admin.username }}</th>
                @for (name of values; track name) {
                  <th class="number">{{ t().leaderboard.values[name] }}</th>
                }
              </tr>
            </thead>
            <tbody>
              @for (row of rows(); track row.username) {
                <tr class="max-md:flex max-md:flex-col" [class.bg-raised]="row.isMe">
                  <td [attr.data-label]="t().leaderboard.rank" class="text-muted">
                    {{ row.rank }}
                  </td>
                  <td class="max-md:order-first">
                    <span class="min-w-0 font-semibold break-all">{{ row.username }}</span>
                    @if (row.isMe) {
                      <span class="tag md:ml-2">{{ t().leaderboard.you }}</span>
                    }
                  </td>
                  @for (name of values; track name) {
                    <td
                      class="number"
                      [class]="value() === name ? 'font-semibold' : 'text-muted'"
                      [attr.data-label]="t().leaderboard.values[name]"
                    >
                      {{ formatNumber(row.loot[name]) }}
                    </td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </div>
      } @else {
        <p class="text-sm text-muted">{{ t().leaderboard.empty }}</p>
      }
    } @else if (entries.error()) {
      <app-error-view [message]="entries.error()" />
    } @else {
      <app-loading-view />
    }
  `,
})
export class LeaderboardComponent {
  protected readonly t = t;
  protected readonly formatNumber = formatNumber;
  protected readonly values = VALUES;
  protected readonly periods = PERIODS;
  private readonly instances = inject(InstancesService);
  private readonly auth = inject(AuthService);

  protected readonly entries = lastingResource({ loader: () => this.instances.leaderboard() });
  protected readonly value = signal<(typeof VALUES)[number]>('games');
  protected readonly period = signal<(typeof PERIODS)[number]>('last_thirty_days');

  /** The best first. Those with the same amount share a place. */
  protected readonly rows = computed(() => {
    const value = this.value();
    const me = this.auth.currentUser()?.username;
    const rows = (this.entries.value() ?? [])
      .map((entry) => ({
        username: entry.username,
        isMe: entry.username === me,
        loot: entry[this.period()],
      }))
      .sort((a, b) => b.loot[value] - a.loot[value]);
    return rows.map((row) => ({
      ...row,
      rank: 1 + rows.filter((other) => other.loot[value] > row.loot[value]).length,
    }));
  });
}
