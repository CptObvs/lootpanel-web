import { Component, computed, inject } from '@angular/core';
import { Chat } from '../chat';
import { injectNow } from '../clock';
import { t } from '../i18n/i18n';
import { storedText } from '../stored-choice';
import { Button } from './button';
import { Icon } from './icon';
import { Sprite } from './sprite';
import { UserName } from './user-name';

const SHOWN_MS = 3_600_000;
/** So that long messages are not faster than short ones. */
const SECONDS_PER_LETTER = 0.15;
const BASE_SECONDS = 12;

/** The latest message from a megaphone runs across every page for an hour, or until it is closed. */
@Component({
  selector: 'app-announcement',
  imports: [Button, Icon, Sprite, UserName],
  host: { class: 'block empty:hidden' },
  template: `
    @if (message(); as item) {
      <section
        class="mb-4 flex items-center gap-2 rounded-lg border border-accent-edge bg-accent/15 py-1 pr-1 pl-3 text-sm"
        [attr.aria-label]="t().shop.extraTexts.megaphone.name"
      >
        <app-sprite class="size-6 shrink-0" name="megaphone" />
        <div class="ticker min-w-0 flex-1" [style.--ticker-time]="seconds() + 's'">
          <p>
            <app-user-name class="mr-1.5 align-bottom font-semibold" [user]="item" />
            <span>{{ item.message }}</span>
          </p>
        </div>
        <app-button
          variant="ghost"
          [label]="t().community.closeMessage"
          (click)="closed.set(item.id)"
          ><app-icon name="close"
        /></app-button>
      </section>
    }
  `,
})
export class Announcement {
  protected readonly t = t;
  private readonly chat = inject(Chat);
  private readonly now = injectNow();
  protected readonly closed = storedText('closed-announcement');
  protected readonly message = computed(() => {
    const latest = this.chat
      .messages()
      .filter(({ loud }) => loud)
      .at(-1);
    const isNew = latest && Date.parse(latest.sent_at) > this.now() - SHOWN_MS;
    return isNew && latest.id !== this.closed.value() ? latest : null;
  });
  protected readonly seconds = computed(
    () => BASE_SECONDS + (this.message()?.message.length ?? 0) * SECONDS_PER_LETTER,
  );
}
