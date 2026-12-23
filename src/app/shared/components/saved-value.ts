import { afterRenderEffect, Directive, ElementRef, inject, input } from '@angular/core';
import { InstanceList } from '../instance-list';

/**
 * The saved value of a checkbox, select or input whose changes are saved at once. A normal binding would keep
 * showing the new value when saving fails, because nothing has changed for Angular.
 */
@Directive({ selector: 'input[savedValue], select[savedValue]' })
export class SavedValue {
  readonly savedValue = input.required<boolean | number | string>();

  constructor() {
    const element =
      inject<ElementRef<HTMLInputElement | HTMLSelectElement>>(ElementRef).nativeElement;
    const list = inject(InstanceList);
    // After rendering, because a select needs its options first.
    afterRenderEffect(() => {
      list.failures();
      const value = this.savedValue();
      if (typeof value === 'boolean') (element as HTMLInputElement).checked = value;
      else element.value = String(value);
    });
  }
}
