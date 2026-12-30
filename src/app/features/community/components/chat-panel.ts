import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { form, FormField, FormRoot, maxLength } from '@angular/forms/signals';
import { AuthService } from '../../../core/auth/auth.service';
import { Chat } from '../../../shared/chat';
import { Button } from '../../../shared/components/button';
import { ErrorView } from '../../../shared/components/error-view';
import { Icon } from '../../../shared/components/icon';
import { Sprite } from '../../../shared/components/sprite';
import { formatDateTime, formatTime } from '../../../shared/dates';
import { t } from '../../../shared/i18n/i18n';
import { ToastService } from '../../../shared/toast.service';

const MAX_LENGTH = 300;

/** The chat of all users. */
@Component({
  selector: 'app-chat-panel',
  imports: [Button, ErrorView, FormField, FormRoot, Icon, Sprite],
  host: { class: 'panel flex flex-col overflow-hidden', '(document:visibilitychange)': 'read()' },
  template: `
    <h2 class="panel-title border-b border-line p-4">{{ t().community.chat }}</h2>
    @if (chat.error()) {
      <app-error-view class="p-4" [message]="chat.error()" />
    }
    <!-- Reversed, so that it starts and stays at the end. -->
    <div
      class="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto"
      tabindex="0"
      role="log"
      [attr.aria-label]="t().community.chat"
    >
      <ol class="mt-auto space-y-3 p-4">
        @for (item of messages(); track item.id) {
          <li class="group relative pr-8 text-sm">
            <p class="flex items-baseline gap-2">
              <span class="truncate font-semibold" [class.text-brand]="item.isOwn">{{
                item.username
              }}</span>
              @if (item.flair) {
                <app-sprite class="size-4 shrink-0 self-center" [name]="item.flair" />
              }
              @if (item.level) {
                <span class="shrink-0 text-xs text-muted">{{
                  t().community.level(item.level)
                }}</span>
              }
              <time
                class="shrink-0 text-xs text-muted tabular-nums"
                [attr.datetime]="item.sent_at"
                [title]="formatDateTime(item.sent_at)"
                >{{ item.time }}</time
              >
            </p>
            <p class="break-words">{{ item.message }}</p>
            @if (item.isOwn || canDeleteAll()) {
              <button
                type="button"
                class="absolute -top-1 -right-2 grid size-7 place-items-center rounded-md text-muted opacity-0 group-hover:opacity-100 hover:bg-raised hover:text-ink focus-visible:opacity-100 pointer-coarse:size-10 pointer-coarse:opacity-100"
                [attr.aria-label]="t().community.deleteMessage"
                [title]="t().community.deleteMessage"
                (click)="delete(item.id)"
              >
                <app-icon name="close" />
              </button>
            }
          </li>
        } @empty {
          <li class="text-sm text-muted">{{ t().community.noMessages }}</li>
        }
      </ol>
    </div>
    <form class="flex gap-2 border-t border-line p-3" [formRoot]="form">
      <input
        type="text"
        class="field min-w-0 flex-1"
        autocomplete="off"
        [attr.aria-label]="t().community.message"
        [placeholder]="t().community.message"
        [formField]="form.message"
      />
      <app-button
        type="submit"
        variant="secondary"
        [disabled]="!form.message().value().trim()"
        [loading]="form().submitting()"
        >{{ t().community.send }}</app-button
      >
    </form>
  `,
})
export class ChatPanel {
  protected readonly t = t;
  protected readonly formatDateTime = formatDateTime;
  protected readonly chat = inject(Chat);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  /** By user id. */
  readonly levels = input.required<ReadonlyMap<string, number>>();

  protected readonly canDeleteAll = computed(() => this.auth.can('manage_users'));
  protected readonly messages = computed(() => {
    const today = new Date().toDateString();
    return this.chat.messages().map((message) => ({
      ...message,
      isOwn: message.user_id === this.auth.currentUser()?.id,
      level: this.levels().get(message.user_id),
      time:
        new Date(message.sent_at).toDateString() === today
          ? formatTime(message.sent_at)
          : formatDateTime(message.sent_at),
    }));
  });
  protected readonly form = form(
    signal({ message: '' }),
    (path) => maxLength(path.message, MAX_LENGTH),
    { submission: { action: () => this.send() } },
  );

  constructor() {
    effect(() => {
      this.chat.messages();
      this.read();
    });
  }

  protected read(): void {
    if (document.visibilityState === 'visible') this.chat.markAsRead();
  }

  protected delete(id: string): void {
    this.chat.delete(id).catch(this.toast.showError);
  }

  private async send(): Promise<void> {
    const message = this.form.message().value().trim();
    if (!message) return;
    // At once, so that the next message can be typed meanwhile.
    this.form().reset({ message: '' });
    try {
      await this.chat.send(message);
    } catch (error) {
      if (!this.form.message().value()) this.form().reset({ message });
      this.toast.showError(error as Error);
    }
  }
}
