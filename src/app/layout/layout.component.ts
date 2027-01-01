import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { isOffline } from '../api/connection';
import { AuthService } from '../core/auth/auth.service';
import { PushService } from '../core/push.service';
import { AccountRequestsService } from '../shared/account-requests.service';
import { APP_NAME, APP_VERSION, RELEASE_URL } from '../shared/app-name';
import { needsAttention } from '../shared/attention';
import { BlackjackRound } from '../shared/blackjack-round';
import { Chat } from '../shared/chat';
import { CodesService } from '../shared/codes.service';
import { Announcement } from '../shared/components/announcement';
import { Button } from '../shared/components/button';
import { Glyph } from '../shared/components/glyph';
import { Icon } from '../shared/components/icon';
import { InviteCodes } from '../shared/components/invite-codes';
import { Sprite } from '../shared/components/sprite';
import { t } from '../shared/i18n/i18n';
import { InstanceList } from '../shared/instance-list';
import { InstancesService } from '../shared/instances.service';
import { lastingResource } from '../shared/lasting-resource';
import { OnlineUsers } from '../shared/online-users';
import { pollWhileVisible } from '../shared/polling';
import { RouletteRound } from '../shared/roulette-round';
import { ToastService } from '../shared/toast.service';
import { UpdatesService } from '../shared/updates.service';
import { ADMIN_PATH, BOTS_PATH, COMMUNITY_PATH, NAVIGATION } from './navigation';

const REQUESTS_REFRESH_MS = 300_000;
/** As in the API, which counts each of these times once. */
const VISIT_MS = 300_000;

@Component({
  selector: 'app-layout',
  imports: [
    Announcement,
    Button,
    Glyph,
    Icon,
    InviteCodes,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    Sprite,
  ],
  providers: [BlackjackRound, Chat, InstanceList, OnlineUsers, RouletteRound],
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
  /** From the start, so that greetings arrive on every page. */
  protected readonly online = inject(OnlineUsers);
  protected readonly push = inject(PushService);
  private readonly instances = inject(InstancesService);
  /** Tells the server that somebody is looking. Whether it works does not matter to them. */
  private readonly visits = lastingResource({ loader: () => this.instances.visit() });

  protected readonly t = t;
  protected readonly isOffline = isOffline;
  protected readonly appName = APP_NAME;
  protected readonly version = APP_VERSION;
  protected readonly releaseUrl = RELEASE_URL;
  protected readonly navigation = computed(() =>
    NAVIGATION.filter((item) => !item.permission || this.auth.can(item.permission)).map((item) => ({
      ...item,
      hint: this.hint(item.path),
    })),
  );

  constructor() {
    this.push.refresh();
    pollWhileVisible(this.requests.requests, REQUESTS_REFRESH_MS);
    pollWhileVisible(this.visits, VISIT_MS);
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
      const count = this.chat.unread();
      return { count, text: t().nav.unread(count), calm: true };
    }
    return null;
  }
}
