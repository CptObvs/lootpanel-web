import { Component } from '@angular/core';
import { t } from '../i18n/i18n';
import { LoadingSpinner } from './loading-spinner';

@Component({
  selector: 'app-loading-view',
  imports: [LoadingSpinner],
  host: {
    class: 'flex justify-center py-10 text-muted',
    role: 'status',
    '[attr.aria-label]': 't().common.loading',
  },
  template: `<app-loading-spinner />`,
})
export class LoadingView {
  protected readonly t = t;
}
