import { Component, input } from '@angular/core';
import { Icon } from '../../../shared/components/icon';

let nextId = 0;

/** A button that opens a list of actions, which are the buttons inside this element. */
@Component({
  selector: 'app-action-menu',
  imports: [Icon],
  template: `
    <button
      type="button"
      class="button button-ghost button-icon"
      [attr.popovertarget]="id"
      [attr.aria-label]="label()"
      [title]="label()"
    >
      <app-icon name="more" class="size-5" />
    </button>
    <div #menu popover class="menu" [id]="id" (click)="menu.hidePopover()"><ng-content /></div>
  `,
})
export class ActionMenu {
  readonly label = input.required<string>();
  protected readonly id = `menu-${nextId++}`;
}
