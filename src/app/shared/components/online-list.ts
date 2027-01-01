import { Component, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';
import { type Reaction, REACTIONS } from '../casino.service';
import { burst } from '../effects';
import { t } from '../i18n/i18n';
import { OnlineUsers } from '../online-users';
import { ToastService } from '../toast.service';
import { Sprite } from './sprite';
import { UserName } from './user-name';

/** The others who are online. Choosing one offers pictures to send. Nothing while the user is alone. */
@Component({
  selector: 'app-online-list',
  imports: [Sprite, UserName],
  host: { class: 'block empty:hidden' },
  template: `
    @if (others().length > 0) {
      <div class="border-b border-line px-4 py-2 text-sm">
        <ul
          class="flex max-h-24 flex-wrap items-center gap-x-1 overflow-y-auto"
          [attr.aria-label]="t().online.title"
        >
          @for (user of others(); track user.user_id) {
            <li class="max-w-full">
              <button
                type="button"
                class="flex min-h-8 max-w-full items-center gap-2 rounded-md px-2 hover:bg-raised aria-expanded:bg-raised pointer-coarse:min-h-11"
                [attr.aria-expanded]="chosen() === user.user_id"
                [title]="t().online.greet(user.username)"
                (click)="toggle(user.user_id)"
              >
                <i class="size-2 shrink-0 rounded-full bg-good" aria-hidden="true"></i>
                <app-user-name [user]="user" />
              </button>
            </li>
          }
        </ul>
        @if (greeted(); as user) {
          <div
            class="flex items-center gap-1 pl-2"
            role="group"
            [attr.aria-label]="t().online.greet(user.username)"
          >
            <span class="mr-auto min-w-0 truncate text-xs text-muted">{{
              t().online.greet(user.username)
            }}</span>
            @for (reaction of reactions; track reaction) {
              <button
                type="button"
                class="reaction-button"
                [attr.aria-label]="t().casino.reactions[reaction]"
                [title]="t().casino.reactions[reaction]"
                (click)="send(user.user_id, reaction, $event)"
              >
                <app-sprite class="size-6" [name]="reaction" />
              </button>
            }
          </div>
        }
      </div>
    }
  `,
})
export class OnlineList {
  protected readonly t = t;
  protected readonly reactions = REACTIONS;
  private readonly online = inject(OnlineUsers);
  private readonly me = inject(AuthService).currentUser;
  private readonly toast = inject(ToastService);
  protected readonly others = computed(() =>
    this.online.users().filter(({ user_id }) => user_id !== this.me()?.id),
  );
  protected readonly chosen = signal('');
  protected readonly greeted = computed(() =>
    this.others().find(({ user_id }) => user_id === this.chosen()),
  );

  protected toggle(userId: string): void {
    this.chosen.update((chosen) => (chosen === userId ? '' : userId));
  }

  protected send(userId: string, reaction: Reaction, { currentTarget }: Event): void {
    this.online
      .cheer(userId, reaction)
      .then(() => burst(currentTarget as Element), this.toast.showError);
  }
}
