import { Component, input } from '@angular/core';
import { LoadingSpinner } from './loading-spinner';

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';

/** The only button of the app. Links that look like one use the same classes from styles.css. */
@Component({
  selector: 'app-button',
  imports: [LoadingSpinner],
  host: {
    '[class]': 'fullWidth() ? "block" : "inline-block"',
    // Clicks are handled on this element, which would also get those on a disabled button.
    '[class.pointer-events-none]': 'disabled() || loading()',
  },
  template: `
    <button
      [type]="type()"
      [disabled]="disabled() || loading()"
      [attr.aria-label]="label() || null"
      [title]="label()"
      [class]="'button button-' + variant()"
      [class.w-full]="fullWidth()"
      [class.button-icon]="label()"
      [attr.aria-busy]="loading() || null"
    >
      @if (loading()) {
        <app-loading-spinner />
      }
      <ng-content />
    </button>
  `,
})
export class Button {
  readonly variant = input<ButtonVariant>('primary');
  readonly disabled = input(false);
  readonly loading = input(false);
  readonly fullWidth = input(false);
  readonly type = input<'button' | 'submit'>('button');
  /** Name of a button that only shows an icon. */
  readonly label = input('');
}
