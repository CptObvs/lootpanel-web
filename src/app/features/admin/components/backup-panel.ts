import { Component, inject, signal } from '@angular/core';
import { formatBytes } from '../../../shared/bytes';
import { Button } from '../../../shared/components/button';
import { ErrorView } from '../../../shared/components/error-view';
import { LoadingSpinner } from '../../../shared/components/loading-spinner';
import { LoadingView } from '../../../shared/components/loading-view';
import { Modal } from '../../../shared/components/modal';
import { formatDateTime } from '../../../shared/dates';
import { t } from '../../../shared/i18n/i18n';
import { lastingResource } from '../../../shared/lasting-resource';
import { trackLoading } from '../../../shared/loading';
import { saveFile } from '../../../shared/save-file';
import { type Backup, ServerService } from '../../../shared/server.service';
import { ToastService } from '../../../shared/toast.service';
import { Confirmation } from '../confirmation';
import { reloadAfterRestart } from '../restart';
import { ActionMenu } from '../../../shared/components/action-menu';

/** Copies of the database. */
@Component({
  selector: 'app-backup-panel',
  imports: [ActionMenu, Button, ErrorView, LoadingSpinner, LoadingView, Modal],
  host: { class: 'panel block' },
  templateUrl: './backup-panel.html',
})
export class BackupPanel {
  protected readonly t = t;
  protected readonly formatBytes = formatBytes;
  protected readonly formatDateTime = formatDateTime;
  private readonly server = inject(ServerService);
  private readonly toast = inject(ToastService);
  private readonly confirmation = inject(Confirmation);

  protected readonly backups = lastingResource({ loader: () => this.server.backups() });
  protected readonly creating = signal(false);
  protected readonly isRestoring = signal(false);

  protected create(): void {
    this.confirmation.report(
      trackLoading(this.creating, this.server.createBackup()),
      t().backups.created,
      this.backups.reload,
    );
  }

  protected askToDownload({ name }: Backup): void {
    this.confirmation.ask({
      title: t().backups.downloadTitle,
      message: t().backups.downloadText,
      action: t().backups.download,
      variant: 'primary',
      onConfirm: () =>
        this.server
          .downloadBackup(name)
          .then((content) => saveFile(content, name), this.toast.showError),
    });
  }

  protected askToRestore({ name, created_at }: Backup): void {
    this.confirmation.ask({
      title: t().backups.restoreTitle(formatDateTime(created_at)),
      message: t().backups.restoreText,
      action: t().backups.restore,
      onConfirm: () => this.restore(name),
    });
  }

  protected askToDelete({ name, created_at }: Backup): void {
    this.confirmation.ask({
      title: t().backups.deleteTitle(formatDateTime(created_at)),
      message: t().backups.deleteText,
      action: t().common.delete,
      onConfirm: () =>
        this.confirmation.report(
          this.server.deleteBackup(name),
          t().backups.deleted,
          this.backups.reload,
        ),
    });
  }

  private restore(name: string): void {
    this.isRestoring.set(true);
    this.server.restoreBackup(name).then(reloadAfterRestart, (error: Error) => {
      this.isRestoring.set(false);
      this.toast.showError(error);
      this.backups.reload();
    });
  }
}
