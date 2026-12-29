import { Component, inject } from '@angular/core';
import { AdminService } from '../../../shared/admin.service';
import { ErrorView } from '../../../shared/components/error-view';
import { FoldedPanel } from '../../../shared/components/folded-panel';
import { LoadingView } from '../../../shared/components/loading-view';
import { t } from '../../../shared/i18n/i18n';
import { lastingResource } from '../../../shared/lasting-resource';
import { BackupPanel } from '../components/backup-panel';
import { BannedIPList } from '../components/banned-ip-list';
import { ConnectedIPList } from '../components/connected-ip-list';
import { ServerLog } from '../components/server-log';
import { StoragePanel } from '../components/storage-panel';
import { Confirmation } from '../confirmation';

const BAN_HOURS = 24;

/** Backups, disk space, visitors and log. */
@Component({
  selector: 'app-server',
  imports: [
    BackupPanel,
    BannedIPList,
    ConnectedIPList,
    ErrorView,
    FoldedPanel,
    LoadingView,
    ServerLog,
    StoragePanel,
  ],
  host: { class: 'block space-y-5' },
  template: `
    <div class="grid items-start gap-5 lg:grid-cols-2">
      <app-backup-panel />
      <app-storage-panel />
    </div>
    @if (visitors.error() || bans.error(); as error) {
      <app-error-view [message]="error" />
    }
    @if (bans.value()?.length) {
      <app-folded-panel [title]="t().admin.bans" [note]="bans.value()!.length">
        <app-banned-ip-list [bannedIPs]="bans.value()!" (unban)="unban($event)" />
      </app-folded-panel>
    }
    <app-folded-panel [title]="t().admin.visitors" [note]="visitors.value()?.length ?? ''">
      @if (visitors.value(); as list) {
        <app-connected-ip-list
          class="block max-h-96 overflow-y-auto"
          [connectedIPs]="list"
          (banIP)="askToBan($event)"
        />
      } @else if (!visitors.error()) {
        <app-loading-view />
      }
    </app-folded-panel>
    <app-server-log />
  `,
})
export class ServerSection {
  protected readonly t = t;
  private readonly adminService = inject(AdminService);
  private readonly confirmation = inject(Confirmation);
  protected readonly visitors = lastingResource({
    loader: () => this.adminService.listConnectedIPs(),
  });
  protected readonly bans = lastingResource({ loader: () => this.adminService.listBannedIPs() });

  protected askToBan(ip: string): void {
    this.confirmation.ask({
      title: t().admin.banTitle(ip),
      message: t().admin.banText(BAN_HOURS),
      action: t().admin.ban,
      onConfirm: () =>
        this.confirmation.report(
          this.adminService.banIP(ip, BAN_HOURS),
          t().admin.banned(ip),
          () => {
            this.bans.reload();
            this.visitors.reload();
          },
        ),
    });
  }

  protected unban(ip: string): void {
    this.confirmation.report(
      this.adminService.unbanIP(ip),
      t().admin.unbanned(ip),
      this.bans.reload,
    );
  }
}
