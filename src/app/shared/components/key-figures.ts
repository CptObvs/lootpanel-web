import { Component, input } from '@angular/core';

export interface KeyFigure {
  label: string;
  value: string;
  /** What to compare it with, or when it was. */
  note?: string;
}

@Component({
  selector: 'app-key-figures',
  host: { class: 'block' },
  template: `
    <dl class="stats">
      @for (figure of figures(); track figure.label) {
        <div>
          <dt>{{ figure.label }}</dt>
          <dd>
            {{ figure.value }}
            @if (figure.note) {
              <span class="block text-xs font-normal text-muted">{{ figure.note }}</span>
            }
          </dd>
        </div>
      }
    </dl>
  `,
})
export class KeyFigures {
  readonly figures = input.required<KeyFigure[]>();
}
