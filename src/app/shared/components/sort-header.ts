import { booleanAttribute, Component, computed, input } from '@angular/core';
import type { TableSort } from '../table-sort';
import { Icon } from './icon';

/** The head of a column that sorts the table on a click: `<th appSort="name" [sort]="sort" text>Name</th>`. */
@Component({
  selector: 'th[appSort]',
  imports: [Icon],
  host: { class: 'sortable', '[attr.aria-sort]': 'direction()' },
  template: `
    <button type="button" class="group" (click)="sort().toggle(appSort(), text())">
      <ng-content />
      <app-icon
        name="chevron-right"
        class="size-3 transition duration-150"
        [class]="
          direction() === 'ascending'
            ? '-rotate-90'
            : direction()
              ? 'rotate-90'
              : 'rotate-90 opacity-0 group-hover:opacity-60 max-md:hidden pointer-coarse:opacity-40'
        "
      />
    </button>
  `,
})
export class SortHeader {
  readonly appSort = input.required<string>();
  readonly sort = input.required<Pick<TableSort<never>, 'toggle' | 'direction'>>();
  /** Starts with A, instead of the largest number or the latest time. */
  readonly text = input(false, { transform: booleanAttribute });
  protected readonly direction = computed(() => this.sort().direction(this.appSort()));
}
