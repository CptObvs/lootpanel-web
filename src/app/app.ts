import { Component, effect, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { language } from './shared/i18n/i18n';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
})
export class App {
  constructor() {
    const router = inject(Router);
    // From push.js, when somebody clicks a notification.
    navigator.serviceWorker?.addEventListener('message', ({ data }) => {
      if (typeof data?.path === 'string') router.navigateByUrl(data.path);
    });
    effect(() => (document.documentElement.lang = language()));
  }
}
