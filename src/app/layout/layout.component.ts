import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth/auth.service';
import { APP_NAME } from '../shared/app-name';
import { needsAttention } from '../shared/attention';
import { CodesService } from '../shared/codes.service';
import { Button } from '../shared/components/button';
import { Icon } from '../shared/components/icon';
import { InviteCodes } from '../shared/components/invite-codes';
import { Sprite } from '../shared/components/sprite';
import { t } from '../shared/i18n/i18n';
import { InstanceList } from '../shared/instance-list';
import { ToastService } from '../shared/toast.service';
import { UpdatesService } from '../shared/updates.service';
import { ADMIN_PATH, BOTS_PATH, NAVIGATION } from './navigation';

@Component({
  selector: 'app-layout',
  imports: [Button, Icon, InviteCodes, RouterLink, RouterLinkActive, RouterOutlet, Sprite],
  providers: [InstanceList],
  templateUrl: './layout.component.html',
})
export class LayoutComponent {
  protected readonly auth = inject(AuthService);
  protected readonly toast = inject(ToastService);
  protected readonly codes = inject(CodesService);
  protected readonly invites = signal(false);
  private readonly updates = inject(UpdatesService);
  private readonly list = inject(InstanceList);

  protected readonly t = t;
  protected readonly appName = APP_NAME;
  protected readonly navigation = computed(() =>
    NAVIGATION.filter((item) => !item.permission || this.auth.can(item.permission)).map((item) => ({
      ...item,
      hint: this.hint(item.path),
    })),
  );

  /** What waits for the user on a page. */
  private hint(path: string): { count: number; text: string } | null {
    if (path === ADMIN_PATH) {
      const count = this.updates.available();
      return { count, text: t().nav.updates(count) };
    }
    if (path === BOTS_PATH) {
      const count = this.list.own().filter(needsAttention).length;
      return { count, text: t().nav.needAttention(count) };
    }
    return null;
  }
}
