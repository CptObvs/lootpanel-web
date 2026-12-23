import { Component, computed, input } from '@angular/core';
import { encode } from 'uqr';

/** For opening a link on the phone. Always dark on white, so that cameras can read it. */
@Component({
  selector: 'app-qr-code',
  host: { class: 'block rounded-lg bg-white p-1' },
  template: `
    <svg
      role="img"
      class="block size-full text-black"
      shape-rendering="crispEdges"
      [attr.aria-label]="label()"
      [attr.viewBox]="'0 0 ' + code().size + ' ' + code().size"
    >
      <path fill="currentColor" [attr.d]="path()" />
    </svg>
  `,
})
export class QrCode {
  readonly value = input.required<string>();
  readonly label = input.required<string>();
  protected readonly code = computed(() => encode(this.value(), { border: 2 }));
  protected readonly path = computed(() =>
    this.code()
      .data.flatMap((row, y) => row.map((isDark, x) => (isDark ? `M${x} ${y}h1v1h-1z` : '')))
      .join(''),
  );
}
