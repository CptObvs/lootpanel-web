import { Component, computed, inject, input, output, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { AuthService } from '../../../core/auth/auth.service';
import type { User } from '../../../shared/admin.service';
import { formatAgo, formatDate, formatDateTime } from '../../../shared/dates';
import { t } from '../../../shared/i18n/i18n';
import { InstanceList } from '../../../shared/instance-list';
import { SortHeader } from '../../../shared/components/sort-header';
import { TableSort, timeOf } from '../../../shared/table-sort';
import { countBots } from '../bot-counts';
import { ActionMenu } from '../../../shared/components/action-menu';

/** With more users than this they can be searched. */
const MAX_WITHOUT_SEARCH = 5;

export type UserAction = 'coins' | 'limits' | 'password' | 'role' | 'blocked' | 'delete';

@Component({
  selector: 'app-user-list',
  templateUrl: './user-list.html',
  imports: [ActionMenu, FormField, SortHeader],
})
export class UserList {
  protected readonly t = t;
  protected readonly formatAgo = formatAgo;
  protected readonly formatDate = formatDate;
  protected readonly formatDateTime = formatDateTime;
  private readonly currentUser = inject(AuthService).currentUser;
  private readonly list = inject(InstanceList);
  readonly users = input.required<User[]>();
  readonly action = output<{ action: UserAction; user: User }>();

  protected readonly isUnlimited = ({ permissions }: User) => permissions.includes('unlimited');
  protected readonly sort = new TableSort<User>({
    username: (user) => user.username,
    role: (user) => t().admin.roles[user.role],
    bots: (user) => this.botCounts()?.get(user.id)?.total ?? 0,
    invites: (user) => (this.isUnlimited(user) ? Infinity : user.max_invite_codes),
    lastSeen: (user) => timeOf(user.last_seen_at),
    created: (user) => timeOf(user.created_at),
  });
  protected readonly filter = form(signal(''));
  protected readonly showsSearch = computed(() => this.users().length > MAX_WITHOUT_SEARCH);
  protected readonly visibleUsers = computed(() => {
    const query = this.showsSearch() ? this.filter().value().trim().toLowerCase() : '';
    return this.sort.apply(
      this.users().filter((user) => user.username.toLowerCase().includes(query)),
    );
  });
  /** Null while the bots are unknown. */
  protected readonly botCounts = computed(() =>
    this.list.loading() || this.list.error() ? null : countBots(this.list.instances()),
  );

  protected actionsFor(user: User): { id: UserAction; label: string; danger?: boolean }[] {
    const texts = t().admin;
    const role = {
      id: 'role',
      label: user.role === 'admin' ? texts.makeUser : texts.makeAdmin,
    } as const;
    const coins = { id: 'coins', label: texts.giveCoins } as const;
    // Your own password is changed in the settings.
    if (user.id === this.currentUser()?.id) return [coins, role];
    return [
      coins,
      ...(this.isUnlimited(user) ? [] : [{ id: 'limits', label: texts.changeLimits } as const]),
      { id: 'password', label: texts.resetPassword },
      role,
      { id: 'blocked', label: user.blocked ? texts.unban : texts.ban },
      { id: 'delete', label: t().common.delete, danger: true },
    ];
  }
}
