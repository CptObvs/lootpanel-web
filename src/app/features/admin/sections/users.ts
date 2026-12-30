import { Component, inject, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { AuthService } from '../../../core/auth/auth.service';
import { AdminService, type User, type UserLimits } from '../../../shared/admin.service';
import {
  type AccountRequest,
  AccountRequestsService,
} from '../../../shared/account-requests.service';
import { CodesService, DEFAULT_EXPIRY_HOURS, expiryOptions } from '../../../shared/codes.service';
import { Button } from '../../../shared/components/button';
import { ErrorView } from '../../../shared/components/error-view';
import { LoadingView } from '../../../shared/components/loading-view';
import { t } from '../../../shared/i18n/i18n';
import { InstanceList } from '../../../shared/instance-list';
import { lastingResource } from '../../../shared/lasting-resource';
import { trackLoading } from '../../../shared/loading';
import { formatNumber } from '../../../shared/numbers';
import { ToastService } from '../../../shared/toast.service';
import { countBots } from '../bot-counts';
import { AccountRequestList } from '../components/account-request-list';
import { CodeList } from '../components/code-list';
import { GiftDialog } from '../components/gift-dialog';
import { NewPasswordDialog } from '../components/new-password-dialog';
import { NewUserDialog } from '../components/new-user-dialog';
import { UserLimitsDialog } from '../components/user-limits-dialog';
import { type UserAction, UserList } from '../components/user-list';
import { Confirmation } from '../confirmation';

@Component({
  selector: 'app-users',
  imports: [
    AccountRequestList,
    Button,
    CodeList,
    ErrorView,
    FormField,
    GiftDialog,
    LoadingView,
    NewPasswordDialog,
    NewUserDialog,
    UserLimitsDialog,
    UserList,
  ],
  host: { class: 'block space-y-5' },
  templateUrl: './users.html',
})
export class UsersSection {
  protected readonly t = t;
  private readonly adminService = inject(AdminService);
  private readonly codesService = inject(CodesService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly bots = inject(InstanceList);
  private readonly confirmation = inject(Confirmation);

  protected readonly users = lastingResource({ loader: () => this.adminService.listUsers() });
  protected readonly codes = this.codesService.codes;
  private readonly accountRequests = inject(AccountRequestsService);
  protected readonly requests = this.accountRequests.requests;

  protected readonly creatingUser = signal(false);
  protected readonly limitsOf = signal<User | null>(null);
  protected readonly giftFor = signal<User | null>(null);
  protected readonly newPassword = signal<{
    username: string;
    password: string;
    contact?: string;
  } | null>(null);
  protected readonly generatingCode = signal(false);
  protected readonly expiresInHours = form(signal(DEFAULT_EXPIRY_HOURS));
  protected readonly expiryOptions = expiryOptions;

  private readonly actions: Record<UserAction, (user: User) => void> = {
    coins: (user) => this.giftFor.set(user),
    limits: (user) => this.limitsOf.set(user),
    password: (user) => this.askToResetPassword(user),
    role: (user) =>
      user.role === 'admin' ? this.askToTakeRights(user) : this.askToGiveRights(user),
    blocked: (user) => (user.blocked ? this.setBlocked(user, false) : this.askToBlock(user)),
    delete: (user) => this.askToDelete(user),
  };

  protected run({ action, user }: { action: UserAction; user: User }): void {
    this.actions[action](user);
  }

  protected createUser(username: string): void {
    this.showPassword(username, this.adminService.createUser(username));
  }

  protected approve({ id, type, username, note }: AccountRequest): void {
    if (type === 'access') {
      this.report(this.accountRequests.approve(id), t().admin.accountRequests.approved(username));
      return;
    }
    this.confirmation.ask({
      title: t().admin.resetTitle(username),
      message: t().admin.accountRequests.checkContact(note),
      action: t().admin.resetPassword,
      variant: 'primary',
      onConfirm: () =>
        this.accountRequests
          .approve(id)
          .then(
            ({ password }) =>
              this.newPassword.set({ username, password: password ?? '', contact: note }),
            this.toast.showError,
          ),
    });
  }

  protected askToReject({ id, username }: AccountRequest): void {
    this.confirmation.ask({
      title: t().admin.accountRequests.rejectTitle(username),
      message: t().admin.accountRequests.rejectText,
      action: t().common.delete,
      onConfirm: () =>
        this.confirmation.report(
          this.accountRequests.reject(id),
          t().admin.accountRequests.rejected,
        ),
    });
  }

  protected updateLimits({ id }: User, limits: UserLimits): void {
    this.report(this.adminService.updateLimits(id, limits), t().admin.limitUpdated);
  }

  protected giveCoins({ id, username }: User, amount: number): void {
    this.confirmation.report(
      this.adminService.giveCoins(id, amount),
      t().admin.coinsGiven(username, formatNumber(amount)),
    );
  }

  protected generateCode(): void {
    if (this.generatingCode()) return;
    this.confirmation.report(
      trackLoading(
        this.generatingCode,
        this.codesService.generate(Number(this.expiresInHours().value())),
      ),
      t().codes.created,
    );
  }

  protected deleteCode(id: string): void {
    this.confirmation.report(this.codesService.delete(id), t().codes.deleted);
  }

  private askToResetPassword({ id, username }: User): void {
    this.confirmation.ask({
      title: t().admin.resetTitle(username),
      message: t().admin.resetText,
      action: t().admin.resetPassword,
      variant: 'primary',
      onConfirm: () => this.showPassword(username, this.adminService.resetPassword(id)),
    });
  }

  private askToGiveRights({ id, username }: User): void {
    this.confirmation.ask({
      title: t().admin.makeAdminTitle(username),
      message: t().admin.makeAdminText,
      action: t().admin.makeAdmin,
      variant: 'primary',
      onConfirm: () =>
        this.report(this.adminService.updateRole(id, 'admin'), t().admin.roleUpdated),
    });
  }

  private askToTakeRights({ id, username }: User): void {
    const isSelf = id === this.auth.currentUser()?.id;
    this.confirmation.ask({
      title: isSelf ? t().admin.giveUpTitle : t().admin.makeUserTitle(username),
      message: t().admin.makeUserText,
      action: t().admin.makeUser,
      onConfirm: () => {
        const update = this.adminService.updateRole(id, 'user');
        if (isSelf) this.leaveAdminArea(update);
        else this.report(update, t().admin.roleUpdated);
      },
    });
  }

  private askToBlock(user: User): void {
    this.confirmation.ask({
      title: t().admin.blockTitle(user.username),
      message: t().admin.blockText,
      action: t().admin.ban,
      onConfirm: () => this.setBlocked(user, true),
    });
  }

  private setBlocked({ id, username }: User, blocked: boolean): void {
    this.report(
      this.adminService.updateBlocked(id, blocked),
      blocked ? t().admin.banned(username) : t().admin.unbanned(username),
    );
  }

  private askToDelete({ id, username }: User): void {
    const count = countBots(this.bots.instances()).get(id)?.total ?? 0;
    this.confirmation.ask({
      title: t().admin.deleteTitle(username),
      message: t().admin.deleteText(count),
      action: t().common.delete,
      onConfirm: () =>
        this.report(this.adminService.deleteUser(id), t().admin.userDeleted(username)),
    });
  }

  private report(update: Promise<unknown>, success: string): void {
    this.confirmation.report(update, success, this.users.reload);
  }

  private showPassword(username: string, generated: Promise<{ password: string }>): void {
    generated.then(({ password }) => {
      this.newPassword.set({ username, password });
      this.users.reload();
    }, this.toast.showError);
  }

  /** Start again as a normal user, because all pages hold the data of an admin. */
  private leaveAdminArea(update: Promise<unknown>): void {
    update.then(() => window.location.assign('/bots'), this.toast.showError);
  }
}
