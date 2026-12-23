import { Component, input } from '@angular/core';

@Component({
  selector: 'app-empty-value',
  template: `{{ value() || fallback() }}`,
})
export class EmptyValue {
  readonly value = input<string | null | undefined>(null);
  readonly fallback = input('—');
}
