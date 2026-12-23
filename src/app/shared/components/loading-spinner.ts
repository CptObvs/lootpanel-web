import { Component } from '@angular/core';

@Component({
  selector: 'app-loading-spinner',
  host: {
    class: 'block size-4 animate-spin rounded-full border-2 border-current border-t-transparent',
  },
  template: '',
})
export class LoadingSpinner {}
