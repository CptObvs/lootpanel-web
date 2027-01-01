import { inject, Service, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { Reaction } from './casino.service';
import { t } from './i18n/i18n';
import { InstancesService, type OnlineUser } from './instances.service';
import { ToastService } from './toast.service';

/** Who else has LootPanel open. The layout provides it, so that greetings arrive on every page. */
@Service({ autoProvided: false })
export class OnlineUsers {
  private readonly api = inject(InstancesService);
  private readonly toast = inject(ToastService);
  private readonly all = signal<OnlineUser[]>([]);
  readonly users = this.all.asReadonly();

  constructor() {
    this.api.events$.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event.type === 'online') this.all.set(event.users);
      if (event.type === 'cheer') {
        const { username, reaction } = event.cheer;
        this.toast.cheer(t().online.from[reaction](username), reaction);
      }
    });
  }

  cheer(userId: string, reaction: Reaction): Promise<unknown> {
    return this.api.cheer(userId, reaction);
  }
}
