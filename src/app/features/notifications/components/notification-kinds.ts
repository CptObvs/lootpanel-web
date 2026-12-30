import { Component, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../../core/auth/auth.service';
import { SavedValue } from '../../../shared/components/saved-value';
import { t } from '../../../shared/i18n/i18n';
import { trackLoading } from '../../../shared/loading';
import { ToastService } from '../../../shared/toast.service';
import { type NotificationKind, NotificationsService } from '../notifications.service';

const KINDS: NotificationKind[] = ['logins', 'bots', 'games', 'drops', 'points', 'codes', 'shop'];

/** What the user wants to hear about, in browsers and on Discord. Every change is saved at once. */
@Component({
  selector: 'app-notification-kinds',
  imports: [SavedValue],
  host: { class: 'block' },
  template: `
    <h2 class="panel-title">{{ t().settings.kindsTitle }}</h2>
    <p class="text-sm text-muted">{{ t().settings.kindsText }}</p>
    @if (muted(); as muted) {
      <div class="mt-3 grid gap-x-8 gap-y-1 text-sm sm:grid-cols-2">
        @for (kind of kinds(); track kind) {
          <label
            class="flex min-h-9 cursor-pointer items-center justify-between gap-4 pointer-coarse:min-h-11"
          >
            <span class="font-medium">{{ t().settings.kinds[kind] }}</span>
            <input
              #box
              type="checkbox"
              class="switch"
              role="switch"
              [savedValue]="!muted.includes(kind)"
              [disabled]="busy()"
              (change)="toggle(kind, box)"
            />
          </label>
        }
      </div>
    }
  `,
})
export class NotificationKinds {
  protected readonly t = t;
  private readonly notifications = inject(NotificationsService);
  private readonly toast = inject(ToastService);
  private readonly auth = inject(AuthService);

  protected readonly kinds = computed(() =>
    this.auth.can('manage_server') || this.auth.can('manage_users')
      ? [...KINDS, 'admin' as const]
      : KINDS,
  );
  /** Undefined until it is known. */
  protected readonly muted = signal<NotificationKind[] | undefined>(undefined);
  protected readonly busy = signal(false);

  constructor() {
    this.notifications.muted().then((kinds) => this.muted.set(kinds), this.toast.showError);
  }

  protected toggle(kind: NotificationKind, box: HTMLInputElement): void {
    const others = this.muted()!.filter((other) => other !== kind);
    const muted = box.checked ? others : [...others, kind];
    trackLoading(this.busy, this.notifications.mute(muted)).then(
      () => this.muted.set(muted),
      (error: Error) => {
        box.checked = !box.checked;
        this.toast.showError(error);
      },
    );
  }
}
