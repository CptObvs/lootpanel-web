import { computed, effect, inject, Service, signal, untracked } from '@angular/core';
import { lastingResource } from '../../shared/lasting-resource';
import { trackLoading } from '../../shared/loading';
import { ServerService } from '../../shared/server.service';
import { ToastService } from '../../shared/toast.service';
import { UpdatesService } from '../../shared/updates.service';

const UPDATES_POLL_MS = 2_000;

/** Checks the whole server when the admin area opens and on demand, including new updates. */
@Service({ autoProvided: false })
export class ServerChecks {
  private readonly updatesService = inject(UpdatesService);
  private readonly toast = inject(ToastService);
  private readonly updates = this.updatesService.updates;
  private readonly server = inject(ServerService);
  private readonly requestingUpdates = signal(false);

  readonly results = lastingResource({
    loader: async () => ({ checks: await this.server.runChecks(), checkedAt: new Date() }),
  });
  readonly searchingUpdates = computed(
    () => this.requestingUpdates() || !!this.updates.value()?.checking,
  );
  readonly isRunning = computed(() => this.results.isLoading() || this.searchingUpdates());

  constructor() {
    // After a restart the server does not know about updates yet.
    let isFirst = true;
    effect(() => {
      const updates = this.updates.value();
      if (!updates || !isFirst) return;
      isFirst = false;
      if (!updates.checked_at) untracked(() => this.search());
    });
    let wasSearching = false;
    effect((onCleanup) => {
      const isSearching = this.searchingUpdates();
      // The search for updates runs in the background.
      if (this.updates.value()?.checking && !this.updates.isLoading()) {
        // A failed poll changes nothing but the loading, and the next one is due as well.
        const timer = setTimeout(this.updates.reload, UPDATES_POLL_MS);
        onCleanup(() => clearTimeout(timer));
      }
      if (wasSearching && !isSearching) untracked(() => this.results.reload());
      wasSearching = isSearching;
    });
  }

  run(): void {
    if (!this.isRunning()) this.search();
  }

  /** Its end runs the other checks again, as they include the updates. */
  private search(): void {
    trackLoading(
      this.requestingUpdates,
      this.updatesService.check().finally(() => this.updates.reload()),
    ).catch(this.toast.showError);
  }
}
