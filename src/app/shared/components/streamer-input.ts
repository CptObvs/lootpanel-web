import { Component, input, model } from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { t } from '../i18n/i18n';
import { addTwitchNames, isTwitchName, parseTwitchNames } from '../twitch-names';
import { Icon } from './icon';

/** A list of streamers. Enter, a comma or leaving the field turns the text into an entry. */
@Component({
  selector: 'app-streamer-input',
  imports: [Icon],
  host: { class: 'block' },
  template: `
    <div
      class="field flex h-auto! min-h-9 cursor-text flex-wrap items-center gap-1.5 py-1 focus-within:border-brand pointer-coarse:min-h-11"
      (click)="field.focus()"
    >
      @for (name of value(); track name) {
        <span class="tag pr-0.5" [class.text-bad]="!isTwitchName(name)">
          {{ name }}
          <button
            type="button"
            class="grid size-6 place-items-center rounded transition-colors duration-150 hover:text-ink pointer-coarse:size-9"
            [attr.aria-label]="t().twitch.remove(name)"
            (click)="remove(name)"
          >
            <app-icon name="close" class="size-3" />
          </button>
        </span>
      }
      <input
        #field
        type="text"
        autocapitalize="none"
        autocomplete="off"
        spellcheck="false"
        class="min-w-24 flex-1 bg-transparent py-0.5 outline-none placeholder:text-muted"
        [id]="inputId()"
        [attr.aria-describedby]="describedBy() || null"
        [placeholder]="value().length > 0 ? '' : t().twitch.streamersPlaceholder"
        (input)="addWhenSeparated(field)"
        (keydown.enter)="addOnEnter($event, field)"
        (keydown.backspace)="field.value || removeLast()"
        (blur)="add(field)"
      />
    </div>
  `,
})
export class StreamerInput implements FormValueControl<string[]> {
  protected readonly t = t;
  protected readonly isTwitchName = isTwitchName;
  /** For the label. */
  readonly inputId = input.required<string>();
  readonly describedBy = input('');
  readonly value = model<string[]>([]);

  protected addWhenSeparated(field: HTMLInputElement): void {
    if (/[\s,;]/.test(field.value)) this.add(field);
  }

  /** Without text, Enter submits the form as usual. */
  protected addOnEnter(event: Event, field: HTMLInputElement): void {
    if (!field.value.trim()) return;
    event.preventDefault();
    this.add(field);
  }

  protected add(field: HTMLInputElement): void {
    const names = parseTwitchNames(field.value);
    if (names.length > 0) this.value.update((value) => addTwitchNames(value, names));
    field.value = '';
  }

  protected remove(name: string): void {
    this.value.update((value) => value.filter((other) => other !== name));
  }

  protected removeLast(): void {
    this.value.update((value) => value.slice(0, -1));
  }
}
