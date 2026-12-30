import { Component, computed, input } from '@angular/core';
import { glyph, type GlyphName } from '../sprites';

/** A symbol of hard pixels, in the colour of the text. Its size comes from the class of the element. */
@Component({
  selector: 'app-glyph',
  host: { class: 'block shrink-0', 'aria-hidden': 'true' },
  template: `
    <svg
      class="size-full"
      fill="currentColor"
      shape-rendering="crispEdges"
      [attr.viewBox]="'0 0 ' + picture().size + ' ' + picture().size"
    >
      <path [attr.d]="picture().path" />
    </svg>
  `,
})
export class Glyph {
  readonly name = input.required<GlyphName>();
  protected readonly picture = computed(() => glyph(this.name()));
}
