import { Component, input, output } from '@angular/core';
import { SavedValue } from './saved-value';

/** A setting of a bot that is on or off, saved at once. */
@Component({
  selector: 'app-switch-row',
  imports: [SavedValue],
  host: { class: 'block text-sm' },
  template: `
    <label class="flex cursor-pointer items-center justify-between gap-4">
      <span class="min-w-0">
        <span class="font-medium">{{ text().label }}</span>
        @if (text().hint; as hint) {
          <span class="block text-xs text-muted">{{ hint }}</span>
        }
      </span>
      <input
        #box
        type="checkbox"
        class="switch"
        role="switch"
        [savedValue]="value()"
        [disabled]="disabled()"
        (change)="changed.emit(box.checked)"
      />
    </label>
  `,
})
export class SwitchRow {
  readonly text = input.required<{ label: string; hint: string }>();
  readonly value = input.required<boolean>();
  readonly disabled = input(false);
  readonly changed = output<boolean>();
}
