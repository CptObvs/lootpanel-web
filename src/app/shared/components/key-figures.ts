import { Component, input } from '@angular/core';

export interface KeyFigure {
  label: string;
  value: string;
}

@Component({
  selector: 'app-key-figures',
  host: { class: 'block' },
  template: `
    <dl class="stats">
      @for (figure of figures(); track figure.label) {
        <div>
          <dt>{{ figure.label }}</dt>
          <dd>{{ figure.value }}</dd>
        </div>
      }
    </dl>
  `,
})
export class KeyFigures {
  readonly figures = input.required<KeyFigure[]>();
}
