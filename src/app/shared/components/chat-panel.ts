import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { form, FormField, FormRoot, maxLength } from '@angular/forms/signals';
import { AuthService } from '../../core/auth/auth.service';
import { Chat } from '../chat';
import { injectNow } from '../clock';
import { Button } from './button';
import { ErrorView } from './error-view';
import { Icon } from './icon';
import { UserName } from './user-name';
import { formatDateTime, formatTime } from '../dates';
import { t } from '../i18n/i18n';
import { ToastService } from '../toast.service';

const MAX_LENGTH = 300;
/** How long a loud message stays at the top. */
const PINNED_MS = 3_600_000;

/** The chat of all users. */
@Component({
  selector: 'app-chat-panel',
  imports: [Button, ErrorView, FormField, FormRoot, Icon, UserName],
  host: { class: 'panel flex flex-col overflow-hidden', '(document:visibilitychange)': 'read()' },
  template: `
    <h2 class="panel-title border-b border-line p-4">{{ t().community.chat }}</h2>
    @if (chat.error()) {
      <app-error-view class="p-4" [message]="chat.error()" />
    }
    @if (pinned(); as item) {
      <p class="border-b border-line bg-accent/15 px-4 py-2.5 text-sm">
        <app-user-name class="mr-1 align-bottom font-semibold" [user]="item" />
        <span class="break-words">{{ item.message }}</span>
      </p>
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
          <li
            class="group relative text-sm"
            [class]="
              item.loud ? '-mx-2 rounded-md bg-accent/15 py-2 pr-10 pl-2 font-semibold' : 'pr-8'
            "
          >
            <p class="flex items-baseline gap-2">
              <app-user-name class="font-semibold" [class.text-brand]="item.isOwn" [user]="item" />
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
  /** By user id, if the page knows them. */
  readonly levels = input<ReadonlyMap<string, number>>(new Map());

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
  private readonly now = injectNow();
  /** The latest message that somebody has paid for, so that it does not get lost. */
  protected readonly pinned = computed(() =>
    this.chat
      .messages()
      .filter(({ loud, sent_at }) => loud && Date.parse(sent_at) > this.now() - PINNED_MS)
      .at(-1),
  );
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
