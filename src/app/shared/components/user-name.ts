import { Component, input } from '@angular/core';
import type { components } from '../../api/schema';
import { Sprite } from './sprite';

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
  `,
})
export class UserName {
  readonly user =
    input.required<
      Pick<components['schemas']['LeaderboardEntry'], 'username' | 'flair' | 'name_color'>
    >();
}
