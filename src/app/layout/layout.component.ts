import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth/auth.service';
import { PushService } from '../core/push.service';
import { AccountRequestsService } from '../shared/account-requests.service';
import { APP_NAME } from '../shared/app-name';
import { needsAttention } from '../shared/attention';
import { Chat } from '../shared/chat';
import { Duels } from '../shared/duels';
import { CodesService } from '../shared/codes.service';
import { Button } from '../shared/components/button';
import { Glyph } from '../shared/components/glyph';
import { Icon } from '../shared/components/icon';
import { InviteCodes } from '../shared/components/invite-codes';
import { Sprite } from '../shared/components/sprite';
import { t } from '../shared/i18n/i18n';
import { InstanceList } from '../shared/instance-list';
import { pollWhileVisible } from '../shared/polling';
import { ToastService } from '../shared/toast.service';
import { UpdatesService } from '../shared/updates.service';
import { ADMIN_PATH, BOTS_PATH, COMMUNITY_PATH, NAVIGATION } from './navigation';

const REQUESTS_REFRESH_MS = 300_000;

@Component({
  selector: 'app-layout',
  imports: [Button, Glyph, Icon, InviteCodes, RouterLink, RouterLinkActive, RouterOutlet, Sprite],
  providers: [Chat, Duels, InstanceList],
  templateUrl: './layout.component.html',
})
export class LayoutComponent {
  protected readonly auth = inject(AuthService);
  protected readonly toast = inject(ToastService);
  protected readonly codes = inject(CodesService);
  protected readonly invites = signal(false);
  private readonly updates = inject(UpdatesService);
  private readonly requests = inject(AccountRequestsService);
  private readonly list = inject(InstanceList);
  private readonly chat = inject(Chat);
  private readonly duels = inject(Duels);
  protected readonly push = inject(PushService);

  protected readonly t = t;
  protected readonly appName = APP_NAME;
  protected readonly navigation = computed(() =>
    NAVIGATION.filter((item) => !item.permission || this.auth.can(item.permission)).map((item) => ({
      ...item,
      hint: this.hint(item.path),
    })),
  );

  constructor() {
    this.push.refresh();
    pollWhileVisible(this.requests.requests, REQUESTS_REFRESH_MS);
  }

  /** What waits for the user on a page. Unread messages are nothing to do, so they are calm, not gold. */
  private hint(path: string): { count: number; text: string; calm?: boolean } | null {
    if (path === ADMIN_PATH) {
      const updates = this.updates.available();
      const requests = this.requests.count();
      const texts = [
        updates > 0 ? t().nav.updates(updates) : '',
        requests > 0 ? t().nav.requests(requests) : '',
      ];
      return { count: updates + requests, text: texts.filter(Boolean).join(', ') };
    }
    if (path === BOTS_PATH) {
      const count = this.list.own().filter(needsAttention).length;
      return { count, text: t().nav.needAttention(count) };
    }
    if (path === COMMUNITY_PATH) {
      const turns = this.duels.waiting();
      if (turns > 0) return { count: turns, text: t().nav.turns(turns) };
      const count = this.chat.unread();
      return { count, text: t().nav.unread(count), calm: true };
    }
    return null;
  }
}
