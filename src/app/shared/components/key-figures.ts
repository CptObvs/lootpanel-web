import { Component, input } from '@angular/core';
import type { SpriteName } from '../sprites';
import { Sprite } from './sprite';

export interface KeyFigure {
  label: string;
  value: string;
  /** What to compare it with, or when it was. */
  note?: string;
  sprite?: SpriteName;
}

@Component({
  selector: 'app-key-figures',
  imports: [Sprite],
  host: { class: 'block' },
  template: `
    <dl class="stats">
      @for (figure of figures(); track figure.label) {
        <div [class.has-sprite]="figure.sprite">
          @if (figure.sprite) {
            <app-sprite [name]="figure.sprite" />
          }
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
