import { Component, computed, input } from '@angular/core';
import { spritePaths, type SpriteName } from '../sprites';

/** A decorative pixel picture. Its size comes from the class of the element. */
@Component({
  selector: 'app-sprite',
  host: { class: 'block', 'aria-hidden': 'true' },
  template: `
    <svg class="size-full" viewBox="0 0 16 16" shape-rendering="crispEdges">
      @for (path of paths(); track path.color) {
        <path [attr.fill]="path.color" [attr.d]="path.path" />
      }
    </svg>
  `,
})
export class Sprite {
  readonly name = input.required<SpriteName>();
  protected readonly paths = computed(() => spritePaths(this.name()));
}
