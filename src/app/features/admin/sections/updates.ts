import { Component, computed, effect, inject, signal } from '@angular/core';
import { Button } from '../../../shared/components/button';
import { CopyableCode } from '../../../shared/components/copyable-code';
import { ErrorView } from '../../../shared/components/error-view';
import { LoadingView } from '../../../shared/components/loading-view';
import { formatDate, formatDateTime } from '../../../shared/dates';
import { t, translateServerMessage } from '../../../shared/i18n/i18n';
import { InstanceList } from '../../../shared/instance-list';
import { trackLoading } from '../../../shared/loading';
import { botTypeInfo } from '../../../shared/miner-types';
import { ToastService } from '../../../shared/toast.service';
import { UpdatesService } from '../../../shared/updates.service';
import { ServerChecks } from '../server-checks';

const SHORT_COMMIT_LENGTH = 7;

/** Updates of the panel and of the bots' images. */
@Component({
  selector: 'app-updates',
  imports: [Button, CopyableCode, ErrorView, LoadingView],
  host: { class: 'block space-y-5' },
  templateUrl: './updates.html',
})
export class UpdatesSection {
  protected readonly t = t;
  protected readonly translate = translateServerMessage;
  private readonly updatesService = inject(UpdatesService);
  private readonly list = inject(InstanceList);
  private readonly toast = inject(ToastService);
  protected readonly checks = inject(ServerChecks);

  protected readonly updates = this.updatesService.updates;
  protected readonly restarting = signal(false);
  protected readonly outdatedBots = computed(
    () => this.list.instances().filter((instance) => instance.update_available).length,
  );
  protected readonly hasNewCommits = computed(
    () =>
      this.updates.value()?.components.some((component) => component.new_commits.length > 0) ??
      false,
  );

  protected readonly updateCommand = 'sudo docker compose pull && sudo docker compose up -d';
  protected readonly botTypeInfo = botTypeInfo;
  protected readonly formatDate = formatDate;
  protected readonly formatDateTime = formatDateTime;
  protected readonly shortCommit = (sha: string) => sha.slice(0, SHORT_COMMIT_LENGTH);

  constructor() {
    // Restarted bots change the numbers.
    let known = this.outdatedBots();
    effect(() => {
      const outdated = this.outdatedBots();
      if (outdated !== known) this.updates.reload();
      known = outdated;
    });
  }

  protected restartBots(): void {
    trackLoading(this.restarting, this.updatesService.restartBots()).then(
      () => this.toast.show(t().updates.restarting, 'success'),
      this.toast.showError,
    );
  }
}
