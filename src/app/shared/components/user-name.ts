import { Component, input } from '@angular/core';
import type { components } from '../../api/schema';
import { t } from '../i18n/i18n';
import { Sprite } from './sprite';

type Entry = components['schemas']['LeaderboardEntry'];

/** The name of a user with what they have bought for it. */
@Component({
  selector: 'app-user-name',
  imports: [Sprite],
  host: { class: 'inline-flex min-w-0 items-center gap-1.5' },
  template: `
    @let name = user();
    <span class="truncate" [class]="name.name_color ? 'name-' + name.name_color : ''">{{
      name.username
    }}</span>
    @if (name.flair) {
      <app-sprite class="size-4 shrink-0" [name]="name.flair" />
    }
    @if (name.badge) {
      <span class="tag shrink-0">{{ t().shop.badges[name.badge] }}</span>
    }
  `,
})
export class UserName {
  protected readonly t = t;
  readonly user = input.required<
    Pick<Entry, 'username' | 'flair' | 'name_color'> & Partial<Pick<Entry, 'badge'>>
  >();
}
