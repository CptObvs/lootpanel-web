import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth/auth.service';
import { APP_NAME } from '../shared/app-name';
import { needsAttention } from '../shared/attention';
import { CodesService } from '../shared/codes.service';
import { Button } from '../shared/components/button';
import { Icon } from '../shared/components/icon';
import { InviteCodes } from '../shared/components/invite-codes';
import { Preferences } from '../shared/components/preferences';
import { Sprite } from '../shared/components/sprite';
import { t } from '../shared/i18n/i18n';
import { InstanceList } from '../shared/instance-list';
import { botTypeInfo } from '../shared/miner-types';
import { ToastService } from '../shared/toast.service';
import { UpdatesService } from '../shared/updates.service';
import { ADMIN_PATH, NAVIGATION } from './navigation';

@Component({
  selector: 'app-layout',
  imports: [
    Button,
    Icon,
    InviteCodes,
    Preferences,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    Sprite,
  ],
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
      hint: item.path === ADMIN_PATH ? this.updateHint() : this.attentionHint(item.path),
    })),
  );

  private updateHint() {
    const count = this.updates.available();
    return { count, text: t().nav.updates(count) };
  }

  private attentionHint(path: string) {
    const bots = this.list.instances().filter((bot) => botTypeInfo(bot.miner_type).page === path);
    const count = bots.filter(needsAttention).length;
    return { count, text: t().nav.needAttention(count) };
  }
}
